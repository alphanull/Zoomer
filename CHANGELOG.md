# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2025-12-28

### Added

- Initial release of Zoomer:
- Physics-based pan, zoom, and rotate.
- Frame-rate independent physics (consistent feel across 30Hz-120Hz displays).
- Inertia and rubber-banding resistance.
- Pivot-point tracking for stable zooming and rotation.
- Support for `fitContainer` (contain/cover).
- Dynamic boundary handling with `ResizeObserver`.
- lifecycle hooks and custom renderer support (`onRender`, `onUpdate`, `onInteractionStart`, `onInteractionEnd`).
- Comprehensive keyboard support (arrow keys, +/-, 0).
- Public API for programmatic control (`reset`, `applyTransform`).
