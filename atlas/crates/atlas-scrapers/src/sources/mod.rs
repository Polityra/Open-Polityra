//! All data sources. Each module exposes `pub fn def() -> SourceDef`.

pub mod aviation;
pub mod aviation_opensky;
pub mod cyber;
pub mod gdelt;
pub mod gdelt_events;
pub mod market;
pub mod maritime;
pub mod military;
pub mod natural;
pub mod news;
pub mod seismology;
pub mod space;
pub mod wildfire;

use crate::engine::SourceDef;

/// Every built-in source, in recommended startup order.
pub fn all() -> Vec<SourceDef> {
    vec![
        news::def(),
        gdelt::def(),
        gdelt_events::def(),
        aviation::def(),
        aviation_opensky::def(),
        maritime::def(),
        seismology::def(),
        natural::def(),
        wildfire::def(),
        cyber::kev_def(),
        cyber::advisories_def(),
        market::def(),
        space::def(),
    ]
}
