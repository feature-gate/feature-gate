use std::collections::HashMap;

#[derive(Clone, Debug, Default)]
pub struct FeatureContext {
    pub environment: Option<String>,
    pub ip: Option<String>,
    pub properties: Option<HashMap<String, String>>,
    pub session_id: Option<String>,
    pub user_id: Option<String>,
}

impl FeatureContext {
    pub fn builder() -> FeatureContextBuilder {
        FeatureContextBuilder::default()
    }
}

#[derive(Default)]
pub struct FeatureContextBuilder {
    environment: Option<String>,
    ip: Option<String>,
    properties: Option<HashMap<String, String>>,
    session_id: Option<String>,
    user_id: Option<String>,
}

impl FeatureContextBuilder {
    pub fn environment(mut self, v: impl Into<String>) -> Self {
        self.environment = Some(v.into());
        self
    }
    pub fn ip(mut self, v: impl Into<String>) -> Self {
        self.ip = Some(v.into());
        self
    }
    pub fn user_id(mut self, v: impl Into<String>) -> Self {
        self.user_id = Some(v.into());
        self
    }
    pub fn session_id(mut self, v: impl Into<String>) -> Self {
        self.session_id = Some(v.into());
        self
    }
    pub fn properties(mut self, v: HashMap<String, String>) -> Self {
        self.properties = Some(v);
        self
    }

    pub fn build(self) -> FeatureContext {
        FeatureContext {
            environment: self.environment,
            ip: self.ip,
            properties: self.properties,
            session_id: self.session_id,
            user_id: self.user_id,
        }
    }
}
