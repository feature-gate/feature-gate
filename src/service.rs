use crate::error::FeatureGateError;
use crate::provider::FeatureProvider;
use crate::types::FeatureContext;
use serde::de::DeserializeOwned;
use std::sync::Arc;

pub struct FeatureManagementService {
    provider: Arc<dyn FeatureProvider>,
}

impl FeatureManagementService {
    pub fn new(provider: impl FeatureProvider + 'static) -> Self {
        Self {
            provider: Arc::new(provider),
        }
    }

    pub fn is_enabled_blocking(
        &self,
        flag: &str,
        context: Option<FeatureContext>,
    ) -> Result<bool, FeatureGateError> {
        self.provider.is_enabled_blocking(flag, context)
    }

    pub fn are_enabled_blocking(
        &self,
        flags: &[&str],
        context: Option<FeatureContext>,
    ) -> Result<Vec<bool>, FeatureGateError> {
        self.provider.are_enabled_blocking(flags, context)
    }

    pub fn get_config_blocking<T: DeserializeOwned>(
        &self,
        key: &str,
        context: Option<FeatureContext>,
    ) -> Result<T, FeatureGateError> {
        let raw = self
            .provider
            .get_config_blocking_raw(key, context)?
            .ok_or_else(|| {
                FeatureGateError::ConfigDeserializationFailed(format!("config '{}' not found", key))
            })?;
        serde_json::from_value(raw)
            .map_err(|e| FeatureGateError::ConfigDeserializationFailed(e.to_string()))
    }

    pub async fn is_enabled(
        &self,
        flag: &str,
        context: Option<FeatureContext>,
    ) -> Result<bool, FeatureGateError> {
        self.provider.is_enabled(flag, context).await
    }

    pub async fn are_enabled(
        &self,
        flags: &[&str],
        context: Option<FeatureContext>,
    ) -> Result<Vec<bool>, FeatureGateError> {
        self.provider.are_enabled(flags, context).await
    }

    pub async fn get_config<T: DeserializeOwned>(
        &self,
        key: &str,
        context: Option<FeatureContext>,
    ) -> Result<T, FeatureGateError> {
        let raw = self
            .provider
            .get_config_raw(key, context)
            .await?
            .ok_or_else(|| {
                FeatureGateError::ConfigDeserializationFailed(format!("config '{}' not found", key))
            })?;
        serde_json::from_value(raw)
            .map_err(|e| FeatureGateError::ConfigDeserializationFailed(e.to_string()))
    }

    pub async fn shutdown(&self) -> Result<(), FeatureGateError> {
        self.provider.shutdown().await
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use async_trait::async_trait;
    use serde::Deserialize;

    #[derive(Default)]
    struct StubProvider {
        flag_value: bool,
        config: Option<serde_json::Value>,
    }

    #[async_trait]
    impl FeatureProvider for StubProvider {
        fn is_initialized(&self) -> bool {
            true
        }

        async fn initialize(&self) -> Result<(), FeatureGateError> {
            Ok(())
        }

        fn is_enabled_blocking(
            &self,
            _flag: &str,
            _context: Option<FeatureContext>,
        ) -> Result<bool, FeatureGateError> {
            Ok(self.flag_value)
        }

        fn are_enabled_blocking(
            &self,
            flags: &[&str],
            _context: Option<FeatureContext>,
        ) -> Result<Vec<bool>, FeatureGateError> {
            Ok(flags.iter().map(|_| self.flag_value).collect())
        }

        fn get_config_blocking_raw(
            &self,
            _key: &str,
            _context: Option<FeatureContext>,
        ) -> Result<Option<serde_json::Value>, FeatureGateError> {
            Ok(self.config.clone())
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
    }

    #[derive(Debug, Deserialize, PartialEq)]
    struct SampleConfig {
        limit: u32,
    }

    mod is_enabled_blocking {
        use super::*;

        #[test]
        fn returns_true_when_provider_reports_flag_enabled() {
            let service = FeatureManagementService::new(StubProvider {
                flag_value: true,
                ..Default::default()
            });
            assert_eq!(service.is_enabled_blocking("flag", None), Ok(true));
        }

        #[test]
        fn returns_false_when_provider_reports_flag_disabled() {
            let service = FeatureManagementService::new(StubProvider::default());
            assert_eq!(service.is_enabled_blocking("flag", None), Ok(false));
        }
    }

    mod are_enabled_blocking {
        use super::*;

        #[test]
        fn returns_empty_vec_for_empty_flag_list() {
            let service = FeatureManagementService::new(StubProvider::default());
            assert_eq!(service.are_enabled_blocking(&[], None), Ok(vec![]));
        }

        #[test]
        fn returns_one_result_per_flag() {
            let service = FeatureManagementService::new(StubProvider {
                flag_value: true,
                ..Default::default()
            });
            let result = service.are_enabled_blocking(&["a", "b", "c"], None);
            assert_eq!(result, Ok(vec![true, true, true]));
        }
    }

    mod get_config_blocking {
        use super::*;

        #[test]
        fn deserializes_matching_config() {
            let service = FeatureManagementService::new(StubProvider {
                config: Some(serde_json::json!({ "limit": 10 })),
                ..Default::default()
            });
            let config: SampleConfig = service.get_config_blocking("key", None).unwrap();
            assert_eq!(config, SampleConfig { limit: 10 });
        }

        #[test]
        fn errors_when_config_is_missing() {
            let service = FeatureManagementService::new(StubProvider::default());
            let result: Result<SampleConfig, _> = service.get_config_blocking("missing", None);
            assert!(matches!(
                result,
                Err(FeatureGateError::ConfigDeserializationFailed(_))
            ));
        }

        #[test]
        fn errors_when_config_shape_does_not_match() {
            let service = FeatureManagementService::new(StubProvider {
                config: Some(serde_json::json!({ "wrong_field": "oops" })),
                ..Default::default()
            });
            let result: Result<SampleConfig, _> = service.get_config_blocking("key", None);
            assert!(matches!(
                result,
                Err(FeatureGateError::ConfigDeserializationFailed(_))
            ));
        }
    }

    mod async_delegation {
        use super::*;

        #[tokio::test]
        async fn is_enabled_delegates_to_provider() {
            let service = FeatureManagementService::new(StubProvider {
                flag_value: true,
                ..Default::default()
            });
            assert_eq!(service.is_enabled("flag", None).await, Ok(true));
        }

        #[tokio::test]
        async fn are_enabled_delegates_to_provider() {
            let service = FeatureManagementService::new(StubProvider::default());
            assert_eq!(
                service.are_enabled(&["a", "b"], None).await,
                Ok(vec![false, false])
            );
        }

        #[tokio::test]
        async fn get_config_deserializes_matching_config() {
            let service = FeatureManagementService::new(StubProvider {
                config: Some(serde_json::json!({ "limit": 5 })),
                ..Default::default()
            });
            let config: SampleConfig = service.get_config("key", None).await.unwrap();
            assert_eq!(config, SampleConfig { limit: 5 });
        }

        #[tokio::test]
        async fn get_config_errors_when_missing() {
            let service = FeatureManagementService::new(StubProvider::default());
            let result: Result<SampleConfig, _> = service.get_config("missing", None).await;
            assert!(result.is_err());
        }

        #[tokio::test]
        async fn shutdown_delegates_to_provider() {
            let provider = StubProvider::default();
            let service = FeatureManagementService::new(provider);
            assert_eq!(service.shutdown().await, Ok(()));
        }
    }
}
