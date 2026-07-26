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

    fn is_enabled_blocking(
        &self,
        flag: &str,
        context: Option<FeatureContext>,
    ) -> Result<bool, FeatureGateError> {
        let ctx = self.map_context(context);
        Ok(self.client.is_enabled_str(flag, Some(&ctx), false))
    }

    fn are_enabled_blocking(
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

    fn get_config_blocking_raw(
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
        self.is_enabled_blocking(flag, context)
    }

    async fn are_enabled(
        &self,
        flags: &[&str],
        context: Option<FeatureContext>,
    ) -> Result<Vec<bool>, FeatureGateError> {
        self.are_enabled_blocking(flags, context)
    }

    async fn get_config_raw(
        &self,
        key: &str,
        context: Option<FeatureContext>,
    ) -> Result<Option<serde_json::Value>, FeatureGateError> {
        self.get_config_blocking_raw(key, context)
    }

    async fn shutdown(&self) -> Result<(), FeatureGateError> {
        self.client.stop_poll().await;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use unleash_api_client::client::ClientBuilder;

    fn build_provider(environment: &str) -> UnleashProvider {
        let client = ClientBuilder::default()
            .enable_string_features()
            .into_client::<AnyFeature>("http://localhost/unused", "test-app", "test-app", None)
            .expect("offline client construction should not fail");
        UnleashProvider {
            client: Arc::new(client),
            environment: environment.to_string(),
        }
    }

    mod builder {
        use super::*;

        #[tokio::test]
        async fn errors_when_url_is_missing() {
            let result = UnleashProvider::builder()
                .token("secret")
                .build_and_init()
                .await;
            assert!(matches!(
                result,
                Err(FeatureGateError::InitializationFailed(_))
            ));
        }

        #[tokio::test]
        async fn errors_when_token_is_missing() {
            let result = UnleashProvider::builder()
                .url("http://localhost")
                .build_and_init()
                .await;
            assert!(matches!(
                result,
                Err(FeatureGateError::InitializationFailed(_))
            ));
        }
    }

    mod map_context {
        use super::*;

        #[test]
        fn uses_provider_environment_when_context_omits_it() {
            let provider = build_provider("staging");
            let ctx = provider.map_context(None);
            assert_eq!(ctx.environment, "staging");
        }

        #[test]
        fn context_environment_overrides_provider_environment() {
            let provider = build_provider("staging");
            let fc = FeatureContext::builder().environment("prod").build();
            let ctx = provider.map_context(Some(fc));
            assert_eq!(ctx.environment, "prod");
        }

        #[test]
        fn maps_user_id_and_session_id() {
            let provider = build_provider("staging");
            let fc = FeatureContext::builder()
                .user_id("user-1")
                .session_id("session-1")
                .build();
            let ctx = provider.map_context(Some(fc));
            assert_eq!(ctx.user_id, Some("user-1".to_string()));
            assert_eq!(ctx.session_id, Some("session-1".to_string()));
        }

        #[test]
        fn invalid_ip_is_dropped_instead_of_set() {
            let provider = build_provider("staging");
            let fc = FeatureContext::builder().ip("not-an-ip").build();
            let ctx = provider.map_context(Some(fc));
            assert!(ctx.remote_address.is_none());
        }

        #[test]
        fn valid_ip_is_parsed() {
            let provider = build_provider("staging");
            let fc = FeatureContext::builder().ip("127.0.0.1").build();
            let ctx = provider.map_context(Some(fc));
            assert!(ctx.remote_address.is_some());
        }

        #[test]
        fn empty_properties_default_when_none_given() {
            let provider = build_provider("staging");
            let ctx = provider.map_context(None);
            assert!(ctx.properties.is_empty());
        }
    }

    mod evaluation_without_cached_state {
        use super::*;

        #[test]
        fn is_enabled_blocking_defaults_to_false() {
            let provider = build_provider("staging");
            assert_eq!(provider.is_enabled_blocking("flag", None), Ok(false));
        }

        #[test]
        fn are_enabled_blocking_defaults_all_to_false() {
            let provider = build_provider("staging");
            assert_eq!(
                provider.are_enabled_blocking(&["a", "b"], None),
                Ok(vec![false, false])
            );
        }

        #[test]
        fn get_config_blocking_raw_returns_none() {
            let provider = build_provider("staging");
            assert_eq!(provider.get_config_blocking_raw("key", None), Ok(None));
        }

        #[test]
        fn is_initialized_is_always_true() {
            let provider = build_provider("staging");
            assert!(provider.is_initialized());
        }
    }
}
