# Zoomer Documentation

## Modules

<dl>
<dt><a href="#module_InputHandler">InputHandler</a></dt>
<dd><p>Creates a new InputHandler.</p>
</dd>
<dt><a href="#module_PhysicsEngine">PhysicsEngine</a></dt>
<dd><p>Creates a new PhysicsEngine.</p>
</dd>
<dt><a href="#module_utils">utils</a></dt>
<dd><p>Utility functions for Zoomer.
Pure functions with no side effects.</p>
</dd>
<dt><a href="#module_Zoomer">Zoomer</a></dt>
<dd><p>Creates a new Zoomer instance.</p>
</dd>
</dl>

## Typedefs

<dl>
<dt><a href="#InputHandlerDeps">InputHandlerDeps</a> : <code>Object</code></dt>
<dd></dd>
<dt><a href="#PhysicsEngineDeps">PhysicsEngineDeps</a> : <code>Object</code></dt>
<dd></dd>
<dt><a href="#ZoomerOptions">ZoomerOptions</a> : <code>Object</code></dt>
<dd><p>Configuration options for the Zoomer instance.</p>
</dd>
<dt><a href="#ZoomerState">ZoomerState</a> : <code>Object</code></dt>
<dd><p>Current transformation state of the Zoomer element.</p>
</dd>
</dl>

<a name="module_InputHandler"></a>

## InputHandler
Creates a new InputHandler.

**Requires**: [<code>utils</code>](#module_utils)  
**Version**: 1.0.0  
**Author**: Frank Kudermann - alphanull  
**License**: MIT  

| Param | Type | Description |
| --- | --- | --- |
| deps | [<code>InputHandlerDeps</code>](#InputHandlerDeps) | Injected dependencies. |


* [InputHandler](#module_InputHandler)
    * [.init()](#module_InputHandler+init) ℗
    * [.onPointerDown(e)](#module_InputHandler+onPointerDown) ℗
    * [.onPointerMove(e)](#module_InputHandler+onPointerMove) ℗
    * [.onPointerUp(e)](#module_InputHandler+onPointerUp) ℗
    * [.onDoubleTap(e)](#module_InputHandler+onDoubleTap) ℗
    * [.onWheel(e)](#module_InputHandler+onWheel) ℗
    * [.onKeyDown(e)](#module_InputHandler+onKeyDown) ℗
    * [.getGestureState()](#module_InputHandler+getGestureState) ⇒ <code>Object</code> \| <code>null</code> ℗
    * [.applyGestureDelta(prev, curr, baseRect)](#module_InputHandler+applyGestureDelta) ℗
    * [.applyClamp(value, delta, min, max)](#module_InputHandler+applyClamp) ⇒ <code>number</code> ℗
    * [.applyScale(factor, [pivotX], [pivotY], [smooth])](#module_InputHandler+applyScale) ℗
    * [.applyRotation(angle, [pivotX], [pivotY], [smooth])](#module_InputHandler+applyRotation) ℗
    * [.updateTouchAction()](#module_InputHandler+updateTouchAction) ℗
    * [.setInteracting(value)](#module_InputHandler+setInteracting) ℗
    * [.destroy()](#module_InputHandler+destroy)


* * *

<a name="module_InputHandler+init"></a>

### inputHandler.init() ℗
Initializes event listeners on the element.

**Kind**: instance method of [<code>InputHandler</code>](#module_InputHandler)  
**Access**: private  

* * *

<a name="module_InputHandler+onPointerDown"></a>

### inputHandler.onPointerDown(e) ℗
Internal pointer down handler.

**Kind**: instance method of [<code>InputHandler</code>](#module_InputHandler)  
**Access**: private  

| Param | Type | Description |
| --- | --- | --- |
| e | <code>PointerEvent</code> | The pointer event. |


* * *

<a name="module_InputHandler+onPointerMove"></a>

### inputHandler.onPointerMove(e) ℗
Internal pointer move handler.

**Kind**: instance method of [<code>InputHandler</code>](#module_InputHandler)  
**Access**: private  

| Param | Type | Description |
| --- | --- | --- |
| e | <code>PointerEvent</code> | The pointer event. |


* * *

<a name="module_InputHandler+onPointerUp"></a>

### inputHandler.onPointerUp(e) ℗
Internal pointer up/cancel handler.

**Kind**: instance method of [<code>InputHandler</code>](#module_InputHandler)  
**Access**: private  

| Param | Type | Description |
| --- | --- | --- |
| e | <code>PointerEvent</code> | The pointer event. |


* * *

<a name="module_InputHandler+onDoubleTap"></a>

### inputHandler.onDoubleTap(e) ℗
Handles double-tap/double-click to toggle zoom.

**Kind**: instance method of [<code>InputHandler</code>](#module_InputHandler)  
**Access**: private  

| Param | Type | Description |
| --- | --- | --- |
| e | <code>PointerEvent</code> | The pointer event. |


* * *

<a name="module_InputHandler+onWheel"></a>

### inputHandler.onWheel(e) ℗
Internal mouse wheel handler.

**Kind**: instance method of [<code>InputHandler</code>](#module_InputHandler)  
**Access**: private  

| Param | Type | Description |
| --- | --- | --- |
| e | <code>WheelEvent</code> | The wheel event. |


* * *

<a name="module_InputHandler+onKeyDown"></a>

### inputHandler.onKeyDown(e) ℗
Internal keyboard event handler.

**Kind**: instance method of [<code>InputHandler</code>](#module_InputHandler)  
**Access**: private  

| Param | Type | Description |
| --- | --- | --- |
| e | <code>KeyboardEvent</code> | The keyboard event. |


* * *

<a name="module_InputHandler+getGestureState"></a>

### inputHandler.getGestureState() ⇒ <code>Object</code> \| <code>null</code> ℗
Calculates the center point, distance, and angle of active pointers.

**Kind**: instance method of [<code>InputHandler</code>](#module_InputHandler)  
**Returns**: <code>Object</code> \| <code>null</code> - Gesture state { center, distance, angle }.  
**Access**: private  

* * *

<a name="module_InputHandler+applyGestureDelta"></a>

### inputHandler.applyGestureDelta(prev, curr, baseRect) ℗
Translates gesture movements into state changes.

**Kind**: instance method of [<code>InputHandler</code>](#module_InputHandler)  
**Access**: private  

| Param | Type | Description |
| --- | --- | --- |
| prev | <code>Object</code> | Previous gesture state. |
| curr | <code>Object</code> | Current gesture state. |
| baseRect | <code>DOMRect</code> | Base bounding rect of the element. |


* * *

<a name="module_InputHandler+applyClamp"></a>

### inputHandler.applyClamp(value, delta, min, max) ⇒ <code>number</code> ℗
Applies resistance to a delta if it moves a value further out of bounds.

**Kind**: instance method of [<code>InputHandler</code>](#module_InputHandler)  
**Returns**: <code>number</code> - The resisted delta.  
**Access**: private  

| Param | Type | Description |
| --- | --- | --- |
| value | <code>number</code> | Current value. |
| delta | <code>number</code> | Proposed change. |
| min | <code>number</code> | Lower limit. |
| max | <code>number</code> | Upper limit. |


* * *

<a name="module_InputHandler+applyScale"></a>

### inputHandler.applyScale(factor, [pivotX], [pivotY], [smooth]) ℗
Scales the element around a specified pivot point with boundary resistance.

**Kind**: instance method of [<code>InputHandler</code>](#module_InputHandler)  
**Access**: private  

| Param | Type | Default | Description |
| --- | --- | --- | --- |
| factor | <code>number</code> |  | Desired scale factor (relative to current). |
| [pivotX] | <code>number</code> | <code>0</code> | Pivot X coordinate (local, unscaled). |
| [pivotY] | <code>number</code> | <code>0</code> | Pivot Y coordinate (local, unscaled). |
| [smooth] | <code>boolean</code> | <code>false</code> | Whether to use smooth animation (for wheel zoom). |


* * *

<a name="module_InputHandler+applyRotation"></a>

### inputHandler.applyRotation(angle, [pivotX], [pivotY], [smooth]) ℗
Rotates the element around a specified pivot point.

**Kind**: instance method of [<code>InputHandler</code>](#module_InputHandler)  
**Access**: private  

| Param | Type | Default | Description |
| --- | --- | --- | --- |
| angle | <code>number</code> |  | Rotation angle in radians. |
| [pivotX] | <code>number</code> | <code>0</code> | Pivot X coordinate (local, unscaled). |
| [pivotY] | <code>number</code> | <code>0</code> | Pivot Y coordinate (local, unscaled). |
| [smooth] | <code>boolean</code> | <code>false</code> | Whether to use smooth animation (for wheel). |


* * *

<a name="module_InputHandler+updateTouchAction"></a>

### inputHandler.updateTouchAction() ℗
Updates touchAction CSS property based on panMultiTouchOnly and pointer count.

**Kind**: instance method of [<code>InputHandler</code>](#module_InputHandler)  
**Access**: private  

* * *

<a name="module_InputHandler+setInteracting"></a>

### inputHandler.setInteracting(value) ℗
Updates the interaction state and triggers callbacks.

**Kind**: instance method of [<code>InputHandler</code>](#module_InputHandler)  
**Access**: private  

| Param | Type | Description |
| --- | --- | --- |
| value | <code>boolean</code> | Whether interaction is active. |


* * *

<a name="module_InputHandler+destroy"></a>

### inputHandler.destroy()
Cleans up all event listeners.

**Kind**: instance method of [<code>InputHandler</code>](#module_InputHandler)  

* * *

<a name="module_PhysicsEngine"></a>

## PhysicsEngine
Creates a new PhysicsEngine.

**Requires**: [<code>utils</code>](#module_utils)  
**Version**: 1.0.0  
**Author**: Frank Kudermann - alphanull  
**License**: MIT  

| Param | Type | Description |
| --- | --- | --- |
| deps | [<code>PhysicsEngineDeps</code>](#PhysicsEngineDeps) | Injected dependencies. |


* [PhysicsEngine](#module_PhysicsEngine)
    * [.startLoop()](#module_PhysicsEngine+startLoop)
    * [.stop()](#module_PhysicsEngine+stop)
    * [.applyPhysics(timeScale, minS, maxS)](#module_PhysicsEngine+applyPhysics) ℗
    * [.captureMomentum(timeScale)](#module_PhysicsEngine+captureMomentum) ℗
    * [.animateToTarget(timeScale)](#module_PhysicsEngine+animateToTarget) ℗
    * [.checkMotion(minS, maxS)](#module_PhysicsEngine+checkMotion) ⇒ <code>boolean</code> ℗


* * *

<a name="module_PhysicsEngine+startLoop"></a>

### physicsEngine.startLoop()
Starts the animation loop if not already running.

**Kind**: instance method of [<code>PhysicsEngine</code>](#module_PhysicsEngine)  

* * *

<a name="module_PhysicsEngine+stop"></a>

### physicsEngine.stop()
Stops the animation loop.

**Kind**: instance method of [<code>PhysicsEngine</code>](#module_PhysicsEngine)  

* * *

<a name="module_PhysicsEngine+applyPhysics"></a>

### physicsEngine.applyPhysics(timeScale, minS, maxS) ℗
Applies inertia, friction, and restorative spring forces.

**Kind**: instance method of [<code>PhysicsEngine</code>](#module_PhysicsEngine)  
**Access**: private  

| Param | Type | Description |
| --- | --- | --- |
| timeScale | <code>number</code> | Scaling factor based on elapsed time. |
| minS | <code>number</code> | Minimum allowed scale. |
| maxS | <code>number</code> | Maximum allowed scale. |


* * *

<a name="module_PhysicsEngine+captureMomentum"></a>

### physicsEngine.captureMomentum(timeScale) ℗
Converts raw movement from events into smoothed velocity.

**Kind**: instance method of [<code>PhysicsEngine</code>](#module_PhysicsEngine)  
**Access**: private  

| Param | Type | Description |
| --- | --- | --- |
| timeScale | <code>number</code> | Scaling factor based on elapsed time. |


* * *

<a name="module_PhysicsEngine+animateToTarget"></a>

### physicsEngine.animateToTarget(timeScale) ℗
Animates the state towards a programmatic target.

**Kind**: instance method of [<code>PhysicsEngine</code>](#module_PhysicsEngine)  
**Access**: private  

| Param | Type | Description |
| --- | --- | --- |
| timeScale | <code>number</code> | Scaling factor based on elapsed time. |


* * *

<a name="module_PhysicsEngine+checkMotion"></a>

### physicsEngine.checkMotion(minS, maxS) ⇒ <code>boolean</code> ℗
Checks if there is still significant motion to keep the loop alive.

**Kind**: instance method of [<code>PhysicsEngine</code>](#module_PhysicsEngine)  
**Returns**: <code>boolean</code> - True if motion is still active.  
**Access**: private  

| Param | Type | Description |
| --- | --- | --- |
| minS | <code>number</code> | Minimum allowed scale. |
| maxS | <code>number</code> | Maximum allowed scale. |


* * *

<a name="module_utils"></a>

## utils
Utility functions for Zoomer.
Pure functions with no side effects.

**Version**: 1.0.0  
**Author**: Frank Kudermann - alphanull  
**License**: MIT  

* [utils](#module_utils)
    * [.clamp(value, min, max)](#module_utils.clamp) ⇒ <code>number</code>
    * [.normalizeAngle(angle)](#module_utils.normalizeAngle) ⇒ <code>number</code>
    * [.shortestRotationPath(from, to)](#module_utils.shortestRotationPath) ⇒ <code>number</code>
    * [.validateArgs(element, options)](#module_utils.validateArgs)


* * *

<a name="module_utils.clamp"></a>

### utils.clamp(value, min, max) ⇒ <code>number</code>
Clamps a value between min and max (inclusive).

**Kind**: static method of [<code>utils</code>](#module_utils)  
**Returns**: <code>number</code> - The clamped value.  

| Param | Type | Description |
| --- | --- | --- |
| value | <code>number</code> | The value to clamp. |
| min | <code>number</code> | The minimum allowed value. |
| max | <code>number</code> | The maximum allowed value. |


* * *

<a name="module_utils.normalizeAngle"></a>

### utils.normalizeAngle(angle) ⇒ <code>number</code>
Normalizes an angle to the range [0, 360).

**Kind**: static method of [<code>utils</code>](#module_utils)  
**Returns**: <code>number</code> - The normalized angle.  

| Param | Type | Description |
| --- | --- | --- |
| angle | <code>number</code> | The angle in degrees. |


* * *

<a name="module_utils.shortestRotationPath"></a>

### utils.shortestRotationPath(from, to) ⇒ <code>number</code>
Calculates the target angle for shortest-path rotation animation.

**Kind**: static method of [<code>utils</code>](#module_utils)  
**Returns**: <code>number</code> - Adjusted target angle (may be outside 0-360 for smooth animation).  

| Param | Type | Description |
| --- | --- | --- |
| from | <code>number</code> | Current angle in degrees. |
| to | <code>number</code> | Target angle in degrees. |


* * *

<a name="module_utils.validateArgs"></a>

### utils.validateArgs(element, options)
Validates the Zoomer constructor arguments.

**Kind**: static method of [<code>utils</code>](#module_utils)  
**Throws**:

- <code>Error</code> If the arguments are invalid.


| Param | Type | Description |
| --- | --- | --- |
| element | <code>HTMLElement</code> | The DOM element to manipulate. |
| options | <code>Object</code> | The options object to validate. |


* * *

<a name="module_Zoomer"></a>

## Zoomer
Creates a new Zoomer instance.

**Requires**: [<code>utils</code>](#module_utils), [<code>PhysicsEngine</code>](#module_PhysicsEngine), [<code>InputHandler</code>](#module_InputHandler)  
**Version**: 1.0.0  
**Author**: Frank Kudermann - alphanull  
**License**: MIT  

| Param | Type | Description |
| --- | --- | --- |
| element | <code>HTMLElement</code> | The DOM element to manipulate. |
| [options] | [<code>ZoomerOptions</code>](#ZoomerOptions) | Configuration options. |


* [Zoomer](#module_Zoomer)
    * [.element](#module_Zoomer+element) : <code>HTMLElement</code>
    * [.options](#module_Zoomer+options) : [<code>ZoomerOptions</code>](#ZoomerOptions)
    * [.state](#module_Zoomer+state) : [<code>ZoomerState</code>](#ZoomerState)
    * [.baseRect](#module_Zoomer+baseRect) : <code>DOMRect</code> \| <code>null</code> ℗
    * [.containerRect](#module_Zoomer+containerRect) : <code>DOMRect</code> \| <code>null</code> ℗
    * [.frameMove](#module_Zoomer+frameMove) : <code>Object</code> ℗
    * [.resizeObserver](#module_Zoomer+resizeObserver) : <code>ResizeObserver</code> \| <code>null</code> ℗
    * [.resizeHandler](#module_Zoomer+resizeHandler) : <code>function</code> \| <code>null</code> ℗
    * [.initModules()](#module_Zoomer+initModules) ℗
    * [.initResizeObserver()](#module_Zoomer+initResizeObserver) ℗
    * [.updateLayout([applyFit])](#module_Zoomer+updateLayout)
    * [.applyTransform(transform, [immediate])](#module_Zoomer+applyTransform)
    * [.reset([immediate])](#module_Zoomer+reset)
    * [.getBounds(scale, [rotation])](#module_Zoomer+getBounds) ⇒ <code>Object</code> \| <code>null</code> ℗
    * [.render()](#module_Zoomer+render) ℗
    * [.destroy()](#module_Zoomer+destroy)


* * *

<a name="module_Zoomer+element"></a>

### zoomer.element : <code>HTMLElement</code>
The DOM element that is being manipulated.

**Kind**: instance property of [<code>Zoomer</code>](#module_Zoomer)  

* * *

<a name="module_Zoomer+options"></a>

### zoomer.options : [<code>ZoomerOptions</code>](#ZoomerOptions)
Holds the instance configuration for this component.

**Kind**: instance property of [<code>Zoomer</code>](#module_Zoomer)  

* * *

<a name="module_Zoomer+state"></a>

### zoomer.state : [<code>ZoomerState</code>](#ZoomerState)
The current transformation state of the element.

**Kind**: instance property of [<code>Zoomer</code>](#module_Zoomer)  

* * *

<a name="module_Zoomer+baseRect"></a>

### zoomer.baseRect : <code>DOMRect</code> \| <code>null</code> ℗
Cached bounding client rect of the element (untransformed).

**Kind**: instance property of [<code>Zoomer</code>](#module_Zoomer)  
**Access**: private  

* * *

<a name="module_Zoomer+containerRect"></a>

### zoomer.containerRect : <code>DOMRect</code> \| <code>null</code> ℗
Cached bounding client rect of the container.

**Kind**: instance property of [<code>Zoomer</code>](#module_Zoomer)  
**Access**: private  

* * *

<a name="module_Zoomer+frameMove"></a>

### zoomer.frameMove : <code>Object</code> ℗
Frame movement accumulator for velocity calculation.

**Kind**: instance property of [<code>Zoomer</code>](#module_Zoomer)  
**Access**: private  

* * *

<a name="module_Zoomer+resizeObserver"></a>

### zoomer.resizeObserver : <code>ResizeObserver</code> \| <code>null</code> ℗
ResizeObserver for tracking size changes.

**Kind**: instance property of [<code>Zoomer</code>](#module_Zoomer)  
**Access**: private  

* * *

<a name="module_Zoomer+resizeHandler"></a>

### zoomer.resizeHandler : <code>function</code> \| <code>null</code> ℗
Resize handler for window resize events.

**Kind**: instance property of [<code>Zoomer</code>](#module_Zoomer)  
**Access**: private  

* * *

<a name="module_Zoomer+initModules"></a>

### zoomer.initModules() ℗
Initializes sub-modules with their required dependencies.

**Kind**: instance method of [<code>Zoomer</code>](#module_Zoomer)  
**Access**: private  

* * *

<a name="module_Zoomer+initResizeObserver"></a>

### zoomer.initResizeObserver() ℗
Sets up ResizeObserver for layout tracking.

**Kind**: instance method of [<code>Zoomer</code>](#module_Zoomer)  
**Access**: private  

* * *

<a name="module_Zoomer+updateLayout"></a>

### zoomer.updateLayout([applyFit])
Updates cached dimensions and applies fitting strategies.

**Kind**: instance method of [<code>Zoomer</code>](#module_Zoomer)  

| Param | Type | Default | Description |
| --- | --- | --- | --- |
| [applyFit] | <code>boolean</code> | <code>false</code> | If true, reapplies the fitContainer scaling. |


* * *

<a name="module_Zoomer+applyTransform"></a>

### zoomer.applyTransform(transform, [immediate])
Programmatically sets the transformation state.

**Kind**: instance method of [<code>Zoomer</code>](#module_Zoomer)  

| Param | Type | Default | Description |
| --- | --- | --- | --- |
| transform | <code>Object</code> |  | The state parameters to update. |
| [transform.x] | <code>number</code> |  | Target X translation. |
| [transform.y] | <code>number</code> |  | Target Y translation. |
| [transform.scale] | <code>number</code> |  | Target scale factor. |
| [transform.rotation] | <code>number</code> |  | Target rotation in DEGREES. |
| [immediate] | <code>boolean</code> | <code>false</code> | If true, jumps to the state without animation. |


* * *

<a name="module_Zoomer+reset"></a>

### zoomer.reset([immediate])
Resets the element to its initial transformation state.

**Kind**: instance method of [<code>Zoomer</code>](#module_Zoomer)  

| Param | Type | Default | Description |
| --- | --- | --- | --- |
| [immediate] | <code>boolean</code> | <code>false</code> | If true, bypasses animation. |


* * *

<a name="module_Zoomer+getBounds"></a>

### zoomer.getBounds(scale, [rotation]) ⇒ <code>Object</code> \| <code>null</code> ℗
Calculates translation boundaries for a given scale and rotation.

**Kind**: instance method of [<code>Zoomer</code>](#module_Zoomer)  
**Returns**: <code>Object</code> \| <code>null</code> - Bounds object { minX, maxX, minY, maxY } or null.  
**Access**: private  

| Param | Type | Description |
| --- | --- | --- |
| scale | <code>number</code> | The scale factor to calculate bounds for. |
| [rotation] | <code>number</code> | The rotation angle in degrees. |


* * *

<a name="module_Zoomer+render"></a>

### zoomer.render() ℗
Updates the element's CSS transform, or calls custom render function.

**Kind**: instance method of [<code>Zoomer</code>](#module_Zoomer)  
**Access**: private  

* * *

<a name="module_Zoomer+destroy"></a>

### zoomer.destroy()
Cleans up all resources and event listeners.

**Kind**: instance method of [<code>Zoomer</code>](#module_Zoomer)  

* * *

<a name="InputHandlerDeps"></a>

## InputHandlerDeps : <code>Object</code>
**Kind**: global typedef  
**Properties**

| Name | Type | Description |
| --- | --- | --- |
| element | <code>HTMLElement</code> | The DOM element to attach listeners to. |
| state | <code>Object</code> | Shared state (includes target). |
| options | <code>Object</code> | Zoomer options. |
| frameMove | <code>Object</code> | Frame movement accumulator { x, y, s, r }. |
| getBaseRect | <code>function</code> | Returns the cached base bounding rect. |
| getBounds | <code>function</code> | Returns translation bounds for given scale. |
| startLoop | <code>function</code> | Triggers the physics animation loop. |
| updateLayout | <code>function</code> | Refreshes cached layout dimensions. |
| applyTransform | <code>function</code> | Applies a programmatic transform. |
| reset | <code>function</code> | Resets to initial state. |


* * *

<a name="PhysicsEngineDeps"></a>

## PhysicsEngineDeps : <code>Object</code>
**Kind**: global typedef  
**Properties**

| Name | Type | Description |
| --- | --- | --- |
| state | <code>Object</code> | Shared transform state (includes target). |
| options | <code>Object</code> | Zoomer options (friction, springStiffness, etc.). |
| frameMove | <code>Object</code> | Frame movement accumulator { x, y, s, r }. |
| getBounds | <code>function</code> | Returns translation bounds for given scale. |
| render | <code>function</code> | Triggers a render of the current state. |
| getOnUpdate | <code>function</code> | Returns the current onUpdate callback. |
| element | <code>HTMLElement</code> | The DOM element (for will-change optimization). |


* * *

<a name="ZoomerOptions"></a>

## ZoomerOptions : <code>Object</code>
Configuration options for the Zoomer instance.

**Kind**: global typedef  
**Properties**

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| [initialX] | <code>number</code> | <code>0</code> | Initial translation on the X axis in pixels. |
| [initialY] | <code>number</code> | <code>0</code> | Initial translation on the Y axis in pixels. |
| [initialScale] | <code>number</code> | <code>1</code> | Initial scale factor. |
| [initialRotation] | <code>number</code> | <code>0</code> | Initial rotation in degrees. |
| [minScale] | <code>number</code> | <code>0.25</code> | Minimum allowed scale factor. |
| [maxScale] | <code>number</code> | <code>4</code> | Maximum allowed scale factor. |
| [friction] | <code>number</code> | <code>0.1</code> | Friction factor (0 to 1). Higher = stops faster. |
| [springStiffness] | <code>number</code> | <code>0.2</code> | Stiffness of the spring-back motion when limits are exceeded. |
| [resistance] | <code>number</code> | <code>0.8</code> | Resistance factor when dragging/zooming beyond limits (0 to 1). |
| [maxElasticity] | <code>number</code> | <code>100</code> | Maximum distance the element can stretch beyond limits. |
| [physicsEnabled] | <code>boolean</code> | <code>true</code> | Whether inertia and spring-back effects are enabled. |
| [panEnabled] | <code>string</code> | <code>&quot;&#x27;on&#x27;&quot;</code> | Pan interaction mode: 'on', 'off', 'xAxis', or 'yAxis'. |
| [panMultiTouchOnly] | <code>boolean</code> | <code>false</code> | If true, panning with single touch is disabled (allows normal scrolling on touch devices). |
| [zoomEnabled] | <code>boolean</code> | <code>true</code> | Whether pinch-to-zoom and mouse wheel zoom are enabled. |
| [rotationEnabled] | <code>boolean</code> | <code>true</code> | Whether two-finger rotation is enabled. |
| [keyboardEnabled] | <code>boolean</code> | <code>true</code> | Whether arrow keys and +/- zoom are enabled. |
| [doubleTapEnabled] | <code>boolean</code> | <code>true</code> | Whether double-tap/click to toggle zoom is enabled. |
| [wheelModifier] | <code>string</code> | <code>&quot;&#x27;none&#x27;&quot;</code> | Keyboard modifier for mouse wheel zoom. |
| [wheelRotationModifier] | <code>string</code> | <code>&quot;&#x27;alt&#x27;&quot;</code> | Keyboard modifier for mouse wheel rotation. |
| [container] | <code>HTMLElement</code> | <code></code> | Container element for boundary calculations. |
| [boundsEnabled] | <code>boolean</code> | <code>false</code> | Whether translation boundaries are enforced. |
| [fitContainer] | <code>string</code> | <code>&quot;&#x27;none&#x27;&quot;</code> | Fitting strategy: 'none', 'cover', 'contain'. |
| [autoMinScale] | <code>boolean</code> | <code>false</code> | If true, prevents zooming below fitScale when fitContainer is set. |
| [onRender] | <code>function</code> | <code></code> | Custom render function: `(state, element) => void`. |
| [onUpdate] | <code>function</code> | <code></code> | Callback for every state update: `(state) => void`. |
| [onInteractionStart] | <code>function</code> | <code></code> | Callback for when interaction begins. |
| [onInteractionEnd] | <code>function</code> | <code></code> | Callback for when interaction ends. |


* * *

<a name="ZoomerState"></a>

## ZoomerState : <code>Object</code>
Current transformation state of the Zoomer element.

**Kind**: global typedef  
**Properties**

| Name | Type | Description |
| --- | --- | --- |
| x | <code>number</code> | Current X translation in pixels. |
| y | <code>number</code> | Current Y translation in pixels. |
| scale | <code>number</code> | Current scale factor. |
| rotation | <code>number</code> | Current rotation in degrees. |
| pivotX | <code>number</code> | Last zoom/rotation pivot X (local coordinates). |
| pivotY | <code>number</code> | Last zoom/rotation pivot Y (local coordinates). |
| vx | <code>number</code> | Current velocity on the X axis. |
| vy | <code>number</code> | Current velocity on the Y axis. |
| vs | <code>number</code> | Current scale velocity. |
| vr | <code>number</code> | Current rotation velocity in degrees. |
| isInteracting | <code>boolean</code> | Whether a user interaction is in progress. |
| target | <code>Object</code> \| <code>null</code> | Target state for smooth transitions. |
| fitScale | <code>number</code> | Calculated scale factor for fitContainer strategy. |


* * *


