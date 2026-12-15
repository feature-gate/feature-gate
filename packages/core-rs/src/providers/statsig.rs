use crate::error::FeatureGateError;
use crate::provider::FeatureProvider;
use crate::types::FeatureContext;
use async_trait::async_trait;
use serde_json::Value;
use statsig::{Statsig, StatsigOptions, StatsigUser};
use std::collections::HashMap;

// ponytail: statsig is a global singleton — only one StatsigProvider may be active per process
pub struct StatsigProvider;

impl StatsigProvider {
    pub fn builder() -> StatsigProviderBuilder {
        StatsigProviderBuilder::default()
    }
}

#[derive(Default)]
pub struct StatsigProviderBuilder {
    server_secret: Option<String>,
    environment: Option<String>,
}

impl StatsigProviderBuilder {
    pub fn server_secret(mut self, v: impl Into<String>) -> Self {
        self.server_secret = Some(v.into());
        self
    }
    pub fn environment(mut self, v: impl Into<String>) -> Self {
        self.environment = Some(v.into());
        self
    }

    pub async fn build_and_init(self) -> Result<StatsigProvider, FeatureGateError> {
        let secret = self.server_secret.ok_or_else(|| {
            FeatureGateError::InitializationFailed("Statsig server_secret is required".into())
        })?;

        let options = if let Some(env) = self.environment {
            StatsigOptions {
                environment: Some(HashMap::from([("tier".to_string(), env)])),
                ..Default::default()
            }
        } else {
            StatsigOptions::default()
        };

        if let Some(err) = Statsig::initialize_with_options(&secret, options).await {
            return Err(FeatureGateError::InitializationFailed(err.to_string()));
        }

        Ok(StatsigProvider)
    }
}

#[async_trait]
impl FeatureProvider for StatsigProvider {
    fn is_initialized(&self) -> bool {
        Statsig::is_initialized()
    }

    async fn initialize(&self) -> Result<(), FeatureGateError> {
        Ok(())
    }

    fn is_enabled_blocking(
        &self,
        flag: &str,
        context: Option<FeatureContext>,
    ) -> Result<bool, FeatureGateError> {
        let user = map_context_to_user(context);
        Statsig::check_gate(&user, flag)
            .map_err(|e| FeatureGateError::EvaluationFailed(e.to_string()))
    }

    fn are_enabled_blocking(
        &self,
        flags: &[&str],
        context: Option<FeatureContext>,
    ) -> Result<Vec<bool>, FeatureGateError> {
        let user = map_context_to_user(context);
        flags
            .iter()
            .map(|flag| {
                Statsig::check_gate(&user, flag)
                    .map_err(|e| FeatureGateError::EvaluationFailed(e.to_string()))
            })
            .collect()
    }

    fn get_config_blocking_raw(
        &self,
        key: &str,
        context: Option<FeatureContext>,
    ) -> Result<Option<serde_json::Value>, FeatureGateError> {
        let user = map_context_to_user(context);
        let config = Statsig::get_config::<Value>(&user, key)
            .map_err(|e| FeatureGateError::EvaluationFailed(e.to_string()))?;
        Ok(config.value)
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
    ) -> Result<Option<Value>, FeatureGateError> {
        self.get_config_blocking_raw(key, context)
    }

    async fn shutdown(&self) -> Result<(), FeatureGateError> {
        if let Some(err) = Statsig::shutdown().await {
            return Err(FeatureGateError::Shutdown(err.to_string()));
        }
        Ok(())
    }
}

fn map_context_to_user(context: Option<FeatureContext>) -> StatsigUser {
    let Some(ctx) = context else {
        return StatsigUser::with_custom_ids(HashMap::new());
    };

    let mut user = match ctx.user_id {
        Some(uid) => StatsigUser::with_user_id(uid),
        None => StatsigUser::with_custom_ids(HashMap::new()),
    };

    user.ip = ctx.ip;

    let mut custom: HashMap<String, Value> = HashMap::new();
    if let Some(env) = ctx.environment {
        custom.insert("environment".to_string(), Value::String(env));
    }
    if let Some(props) = ctx.properties {
        for (k, v) in props {
            custom.insert(k, Value::String(v));
        }
    }
    if !custom.is_empty() {
        user.custom = Some(custom);
    }

    user
}

#[cfg(test)]
mod tests {
    use super::*;

    mod builder {
        use super::*;

        #[tokio::test]
        async fn errors_when_server_secret_is_missing() {
            let result = StatsigProvider::builder()
                .environment("staging")
                .build_and_init()
                .await;
            assert!(matches!(
                result,
                Err(FeatureGateError::InitializationFailed(_))
            ));
        }
    }

    mod uninitialized_provider {
        use super::*;

        #[test]
        fn is_initialized_is_false_before_any_init_call() {
            assert!(!StatsigProvider.is_initialized());
        }

        #[test]
        fn is_enabled_blocking_errors_without_global_init() {
            let result = StatsigProvider.is_enabled_blocking("flag", None);
            assert!(matches!(result, Err(FeatureGateError::EvaluationFailed(_))));
        }

        #[test]
        fn get_config_blocking_raw_errors_without_global_init() {
            let result = StatsigProvider.get_config_blocking_raw("key", None);
            assert!(matches!(result, Err(FeatureGateError::EvaluationFailed(_))));
        }
    }

    mod map_context_to_user {
        use super::*;

        #[test]
        fn none_context_produces_user_with_empty_custom_ids() {
            let user = map_context_to_user(None);
            assert_eq!(user.user_id, None);
            assert_eq!(user.custom_ids, Some(HashMap::new()));
        }

        #[test]
        fn user_id_is_mapped_when_present() {
            let ctx = FeatureContext::builder().user_id("user-1").build();
            let user = map_context_to_user(Some(ctx));
            assert_eq!(user.user_id, Some("user-1".to_string()));
        }

        #[test]
        fn context_without_user_id_falls_back_to_empty_custom_ids() {
            let ctx = FeatureContext::builder().session_id("session-1").build();
            let user = map_context_to_user(Some(ctx));
            assert_eq!(user.user_id, None);
            assert_eq!(user.custom_ids, Some(HashMap::new()));
        }

        #[test]
        fn ip_is_mapped_onto_user() {
            let ctx = FeatureContext::builder().ip("127.0.0.1").build();
            let user = map_context_to_user(Some(ctx));
            assert_eq!(user.ip, Some("127.0.0.1".to_string()));
        }

        #[test]
        fn environment_is_folded_into_custom_map() {
            let ctx = FeatureContext::builder().environment("prod").build();
            let user = map_context_to_user(Some(ctx));
            assert_eq!(
                user.custom,
                Some(HashMap::from([(
                    "environment".to_string(),
                    Value::String("prod".to_string())
                )]))
            );
        }

        #[test]
        fn properties_are_folded_into_custom_map() {
            let mut props = HashMap::new();
            props.insert("plan".to_string(), "pro".to_string());
            let ctx = FeatureContext::builder().properties(props).build();
            let user = map_context_to_user(Some(ctx));
            assert_eq!(
                user.custom,
                Some(HashMap::from([(
                    "plan".to_string(),
                    Value::String("pro".to_string())
                )]))
            );
        }

        #[test]
        fn custom_stays_none_when_no_environment_or_properties() {
            let ctx = FeatureContext::builder().user_id("user-1").build();
            let user = map_context_to_user(Some(ctx));
            assert_eq!(user.custom, None);
        }
    }
}
