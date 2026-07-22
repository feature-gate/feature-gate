use crate::error::FeatureGateError;
use crate::provider::FeatureProvider;
use crate::types::FeatureContext;
use async_trait::async_trait;
use std::net::IpAddr;
use std::sync::Arc;
use unleash_api_client::client::{Client, ClientBuilder, FeatureKey};
use unleash_api_client::context::{Context as UnleashContext, IPAddress};

// ponytail: dummy FeatureKey so we can use the string-based is_enabled_str / get_variant_str API
#[derive(Debug, Copy, Clone)]
struct AnyFeature;

impl FeatureKey for AnyFeature {
    fn name(self) -> &'static str {
        ""
    }
}

pub struct UnleashProvider {
    client: Arc<Client<AnyFeature>>,
    environment: String,
}

impl UnleashProvider {
    pub fn builder() -> UnleashProviderBuilder {
        UnleashProviderBuilder::default()
    }

    fn map_context(&self, context: Option<FeatureContext>) -> UnleashContext {
        let mut ctx = UnleashContext {
            environment: self.environment.clone(),
            ..Default::default()
        };
        if let Some(fc) = context {
            ctx.user_id = fc.user_id;
            ctx.session_id = fc.session_id;
            ctx.remote_address = fc
                .ip
                .as_deref()
                .and_then(|s| s.parse::<IpAddr>().ok())
                .map(IPAddress);
            if let Some(env) = fc.environment {
                ctx.environment = env;
            }
            ctx.properties = fc.properties.unwrap_or_default();
        }
        ctx
    }
}

#[derive(Default)]
pub struct UnleashProviderBuilder {
    url: Option<String>,
    token: Option<String>,
    app_name: Option<String>,
    environment: Option<String>,
    refresh_interval: Option<u64>,
}

impl UnleashProviderBuilder {
    pub fn url(mut self, v: impl Into<String>) -> Self {
        self.url = Some(v.into());
        self
    }
    pub fn token(mut self, v: impl Into<String>) -> Self {
        self.token = Some(v.into());
        self
    }
    pub fn app_name(mut self, v: impl Into<String>) -> Self {
        self.app_name = Some(v.into());
        self
    }
    pub fn environment(mut self, v: impl Into<String>) -> Self {
        self.environment = Some(v.into());
        self
    }
    pub fn refresh_interval(mut self, v: u64) -> Self {
        self.refresh_interval = Some(v);
        self
    }

    pub async fn build_and_init(self) -> Result<UnleashProvider, FeatureGateError> {
        let url = self.url.ok_or_else(|| {
            FeatureGateError::InitializationFailed("Unleash URL is required".into())
        })?;
        let token = self.token.ok_or_else(|| {
            FeatureGateError::InitializationFailed("Unleash API token is required".into())
        })?;
        let app_name = self.app_name.unwrap_or_else(|| "feature-gate-core".into());
        let environment = self.environment.unwrap_or_else(|| "default".into());
        let refresh_interval = self.refresh_interval.unwrap_or(15);

        let client = ClientBuilder::default()
            .interval(refresh_interval * 1000)
            .enable_string_features()
            .into_client::<AnyFeature>(&url, &app_name, &app_name, Some(token))
            .map_err(|e| FeatureGateError::InitializationFailed(e.to_string()))?;

        client.register().await.map_err(|e| {
            FeatureGateError::InitializationFailed(format!("Failed to register client: {e}"))
        })?;

        let client = Arc::new(client);

        tokio::spawn({
            let c = Arc::clone(&client);
            async move { c.poll_for_updates().await }
        });

        Ok(UnleashProvider {
            client,
            environment,
        })
    }
}

#[async_trait]
impl FeatureProvider for UnleashProvider {
    fn is_initialized(&self) -> bool {
        true
    }

    async fn initialize(&self) -> Result<(), FeatureGateError> {
        Ok(())
    }

    fn is_enabled_sync(
        &self,
        flag: &str,
        context: Option<FeatureContext>,
    ) -> Result<bool, FeatureGateError> {
        let ctx = self.map_context(context);
        Ok(self.client.is_enabled_str(flag, Some(&ctx), false))
    }

    fn are_enabled_sync(
        &self,
        flags: &[&str],
        context: Option<FeatureContext>,
    ) -> Result<Vec<bool>, FeatureGateError> {
        let ctx = self.map_context(context);
        Ok(flags
            .iter()
            .map(|flag| self.client.is_enabled_str(flag, Some(&ctx), false))
            .collect())
    }

    fn get_config_sync_raw(
        &self,
        key: &str,
        context: Option<FeatureContext>,
    ) -> Result<Option<serde_json::Value>, FeatureGateError> {
        let ctx = self.map_context(context);
        let variant = self.client.get_variant_str(key, &ctx);
        if variant.enabled {
            if let (Some(payload_type), Some(value)) =
                (variant.payload.get("type"), variant.payload.get("value"))
            {
                let parsed = match payload_type.as_str() {
                    "json" => serde_json::from_str(value)
                        .map_err(|e| FeatureGateError::EvaluationFailed(e.to_string()))?,
                    "number" => value
                        .parse::<f64>()
                        .map(serde_json::Value::from)
                        .map_err(|e| FeatureGateError::EvaluationFailed(e.to_string()))?,
                    _ => serde_json::Value::String(value.clone()),
                };
                return Ok(Some(parsed));
            }
        }
        Ok(None)
    }

    async fn is_enabled(
        &self,
        flag: &str,
        context: Option<FeatureContext>,
    ) -> Result<bool, FeatureGateError> {
        self.is_enabled_sync(flag, context)
    }

    async fn are_enabled(
        &self,
        flags: &[&str],
        context: Option<FeatureContext>,
    ) -> Result<Vec<bool>, FeatureGateError> {
        let ctx = self.map_context(context);
        Ok(flags
            .iter()
            .map(|f| self.client.is_enabled_str(f, Some(&ctx), false))
            .collect())
    }

    async fn get_config_raw(
        &self,
        key: &str,
        context: Option<FeatureContext>,
    ) -> Result<Option<serde_json::Value>, FeatureGateError> {
        self.get_config_sync_raw(key, context)
    }

    async fn shutdown(&self) -> Result<(), FeatureGateError> {
        self.client.stop_poll().await;
        Ok(())
    }
}
