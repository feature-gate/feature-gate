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
