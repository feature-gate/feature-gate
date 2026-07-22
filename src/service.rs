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

    pub fn is_enabled_sync(&self, flag: &str, context: Option<FeatureContext>) -> bool {
        match self.provider.is_enabled_sync(flag, context) {
            Ok(v) => v,
            Err(e) => {
                tracing::error!("is_enabled error for '{}': {}", flag, e);
                false
            }
        }
    }

    pub fn are_enabled_sync(&self, flags: &[&str], context: Option<FeatureContext>) -> Vec<bool> {
        match self.provider.are_enabled_sync(flags, context) {
            Ok(v) => v,
            Err(e) => {
                tracing::error!("are_enabled error: {}", e);
                vec![false; flags.len()]
            }
        }
    }

    pub fn get_config_sync<T: DeserializeOwned>(
        &self,
        key: &str,
        context: Option<FeatureContext>,
    ) -> Option<T> {
        let raw = match self.provider.get_config_sync_raw(key, context) {
            Ok(Some(v)) => v,
            Ok(None) => return None,
            Err(e) => {
                tracing::error!("get_config error for '{}': {}", key, e);
                return None;
            }
        };
        match serde_json::from_value(raw) {
            Ok(v) => Some(v),
            Err(e) => {
                tracing::error!("get_config deserialization failed for '{}': {}", key, e);
                None
            }
        }
    }

    pub async fn is_enabled(&self, flag: &str, context: Option<FeatureContext>) -> bool {
        match self.provider.is_enabled(flag, context).await {
            Ok(v) => v,
            Err(e) => {
                tracing::error!("is_enabled error for '{}': {}", flag, e);
                false
            }
        }
    }

    pub async fn are_enabled(&self, flags: &[&str], context: Option<FeatureContext>) -> Vec<bool> {
        match self.provider.are_enabled(flags, context).await {
            Ok(v) => v,
            Err(e) => {
                tracing::error!("are_enabled error: {}", e);
                vec![false; flags.len()]
            }
        }
    }

    pub async fn get_config<T: DeserializeOwned>(
        &self,
        key: &str,
        context: Option<FeatureContext>,
    ) -> Option<T> {
        let raw = match self.provider.get_config_raw(key, context).await {
            Ok(Some(v)) => v,
            Ok(None) => return None,
            Err(e) => {
                tracing::error!("get_config error for '{}': {}", key, e);
                return None;
            }
        };
        match serde_json::from_value(raw) {
            Ok(v) => Some(v),
            Err(e) => {
                tracing::error!("get_config deserialization failed for '{}': {}", key, e);
                None
            }
        }
    }

    pub async fn shutdown(&self) -> Result<(), FeatureGateError> {
        self.provider.shutdown().await
    }
}
