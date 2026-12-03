export const studioRoutes = Object.freeze([
  {
    "id": "json",
    "slug": "json-formatter",
    "name": "JSON Formatter",
    "heading": "Format and validate JSON online",
    "description": "Format, validate or minify Roblox JSON data locally in your browser.",
    "instructions": "Paste JSON or import a .json file. Select Format JSON for readable indentation or Minify for compact output.",
    "example": "{\"game\":\"Example\",\"enabled\":true}",
    "limit": "Large integers beyond JavaScript's safe precision are rejected rather than silently rounded."
  },
  {
    "id": "diff",
    "slug": "json-compare",
    "name": "JSON Compare",
    "heading": "Compare two JSON documents online",
    "description": "Find added, removed and changed values in Roblox JSON documents without uploading them.",
    "instructions": "Paste original and updated JSON, then select Compare. Inspect the paths and before/after values in the result.",
    "example": "{\"players\":10} → {\"players\":15}",
    "limit": "Object key order is ignored; arrays are compared by index."
  },
  {
    "id": "localization",
    "slug": "localization-editor",
    "name": "Localization Editor",
    "heading": "Edit Roblox localization CSV online",
    "description": "Edit Roblox localization CSV rows, source strings and language columns in a local browser tool.",
    "instructions": "Import a CSV, edit translations, add locale columns or rows, validate the structure and export the CSV.",
    "example": "Key,Context,Example,Source,en,uk\nWELCOME,,,Welcome!,Welcome!,Вітаємо!",
    "limit": "The original column structure is preserved. Review imported spreadsheet formulas before opening CSV in spreadsheet software."
  },
  {
    "id": "color",
    "slug": "color-converter",
    "name": "Color Converter",
    "heading": "Convert HEX and RGB to Roblox Color3",
    "description": "Convert hexadecimal and RGB colors to Color3.fromRGB and normalized Color3.new values.",
    "instructions": "Enter a HEX color or three RGB integers, or use the color picker. Copy the generated Luau expression.",
    "example": "#7299FF → Color3.fromRGB(114, 153, 255)",
    "limit": "RGB channels must be integers from 0 to 255."
  },
  {
    "id": "uuid",
    "slug": "uuid-generator",
    "name": "UUID Generator",
    "heading": "Generate UUIDs locally online",
    "description": "Create random version 4 UUIDs with browser cryptography for development and test data.",
    "instructions": "Choose a quantity from 1 to 100, generate, then copy or download the list.",
    "example": "5 random UUIDs",
    "limit": "Identifiers are generated on your device; do not use them as passwords or secret tokens."
  },
  {
    "id": "timestamp",
    "slug": "timestamp-converter",
    "name": "Timestamp Converter",
    "heading": "Convert Unix timestamps and Roblox DateTime",
    "description": "Convert Unix seconds, milliseconds or ISO dates into UTC, local time and Luau DateTime expressions.",
    "instructions": "Choose an input type and enter the timestamp or ISO date. Use Now for the current time.",
    "example": "2026-01-01T00:00:00Z",
    "limit": "ISO dates require an explicit timezone; invalid calendar dates are rejected."
  },
  {
    "id": "links",
    "slug": "link-inspector",
    "name": "Roblox Link Inspector",
    "heading": "Extract Roblox IDs from links",
    "description": "Inspect supported Roblox links and extract typed public identifiers or usernames locally.",
    "instructions": "Paste a Roblox URL, username or ID. Choose the resource type if the identifier is ambiguous, then inspect.",
    "example": "https://www.roblox.com/games/1818",
    "limit": "A Place ID is not a Universe ID. This tool parses links without verifying resource existence."
  },
  {
    "id": "luau",
    "slug": "json-to-luau",
    "name": "JSON to Luau",
    "heading": "Convert JSON to Luau tables",
    "description": "Convert JSON data into Luau table literals for Roblox development without executing source code.",
    "instructions": "Paste or import valid JSON, select Convert to Luau and review the generated table before copying.",
    "example": "{\"enabled\":true,\"levels\":[1,2,3]}",
    "limit": "JSON null is rejected to avoid silent data loss. Empty arrays and objects both become empty Luau tables."
  },
  {
    "id": "udim2",
    "slug": "udim2-editor",
    "name": "UDim2 Editor",
    "heading": "Visual Roblox UDim2 editor",
    "description": "Resolve Scale and Offset against a parent size and generate Roblox UDim2 code with a visual preview.",
    "instructions": "Set the parent width and height, then edit X and Y Scale and Offset. Convert the resolved pixel coordinates to Scale if needed.",
    "example": "UDim2.new(0.5, 0, 0.5, 0)",
    "limit": "The preview shows resolved coordinates, not a full Roblox layout engine."
  },
  {
    "id": "colorsequence",
    "slug": "colorsequence-editor",
    "name": "ColorSequence Editor",
    "heading": "Visual Roblox ColorSequence editor",
    "description": "Edit Roblox ColorSequence keypoints, preview colors and export a Luau constructor.",
    "instructions": "Edit colors and times, add intermediate keypoints and copy the generated ColorSequence.",
    "example": "ColorSequenceKeypoint.new(0, Color3.fromRGB(114, 153, 255))",
    "limit": "Keypoints must have distinct times and include 0 and 1. Browser color rendering is approximate."
  },
  {
    "id": "numbersequence",
    "slug": "numbersequence-editor",
    "name": "NumberSequence Editor",
    "heading": "Visual Roblox NumberSequence editor",
    "description": "Plot NumberSequence values and envelope bounds and generate Luau keypoints for Roblox.",
    "instructions": "Edit each keypoint's time, value and envelope. Inspect the curve and copy the constructor.",
    "example": "NumberSequenceKeypoint.new(0, 0, 0)",
    "limit": "The shaded region represents envelope bounds, not a simulation of particle behavior."
  },
  {
    "id": "tweeninfo",
    "slug": "tweeninfo-generator",
    "name": "TweenInfo Generator",
    "heading": "Generate Roblox TweenInfo code",
    "description": "Configure Roblox tween duration, easing style, direction, repeats, reversal and delay.",
    "instructions": "Choose the timing and easing parameters, then copy the TweenInfo expression into your Roblox code.",
    "example": "TweenInfo.new(0.5, Enum.EasingStyle.Quad, Enum.EasingDirection.Out, 0, false, 0)",
    "limit": "This generates parameters for TweenService; it does not execute Roblox animations."
  },
  {
    "id": "uipreview",
    "slug": "ui-preview",
    "name": "Roblox UI Preview",
    "heading": "Preview a Roblox UI label",
    "description": "Preview a single Roblox TextLabel with position, size, anchor, color, text and corner radius.",
    "instructions": "Set the parent dimensions and label properties. Inspect the preview and copy the generated Luau.",
    "example": "AnchorPoint = Vector2.new(0.5, 0.5)",
    "limit": "The browser preview is approximate and does not reproduce the complete Roblox UI engine."
  },
  {
    "id": "gradient",
    "slug": "ui-gradient-generator",
    "name": "UI Gradient Generator",
    "heading": "Generate Roblox UIGradient code",
    "description": "Preview color keypoints and rotation and export a Roblox UIGradient constructor.",
    "instructions": "Choose keypoint colors and times, set rotation and copy the generated UIGradient code.",
    "example": "gradient.Rotation = 90",
    "limit": "The gradient preview is approximate; assign the generated gradient to your intended GuiObject."
  },
  {
    "id": "cframe",
    "slug": "cframe-converter",
    "name": "CFrame Converter",
    "heading": "Convert Roblox CFrame rotation matrices and XYZ angles",
    "description": "Convert position and XYZ Euler angles to a CFrame matrix, or recover an equivalent XYZ rotation.",
    "instructions": "Enter position and XYZ angles in degrees, or switch to matrix mode and enter nine row-order matrix values.",
    "example": "CFrame.new(0, 0, 0) * CFrame.Angles(0, math.pi / 2, 0)",
    "limit": "XYZ rotation order differs from the Orientation property's YXZ order. Equivalent Euler angles may differ."
  },
  {
    "id": "localization-audit",
    "slug": "localization-validator",
    "name": "Localization Validator",
    "heading": "Validate Roblox localization CSV translations",
    "description": "Find missing translations, duplicate keys, structural errors and simple placeholder mismatches in Roblox CSV data.",
    "instructions": "Paste or import a localization CSV, select Validate, review the locale summary and download the report.",
    "example": "Hello {name} → Вітаємо {name}",
    "limit": "Checks simple named or numbered placeholders; it does not judge translation quality or all formatting syntax."
  }
]);
export function studioPath(id){const r=studioRoutes.find(t=>t.id===id);return r?'/studio/'+r.slug+'/':null}
// Stable legacy IDs are retained for the existing cloud preference contract.
const tradingSlugs=Object.freeze({history:"market-history",inventory:"public-inventory-viewer",compare:"limited-comparison",trade:"trade-calculator",resale:"resale-calculator",watch:"watchlist",journal:"trade-journal","rap-change":"rap-change","inventory-file":"inventory-file-analyzer","id-list":"limited-id-list"});
export function canonicalToolHref(href){const r=studioRoutes.find(t=>href==='/studio/#'+t.id);if(r)return studioPath(r.id);for(const [id,slug] of Object.entries(tradingSlugs))if(href==='/trading/#'+id)return '/trading/'+slug+'/';return href}
export function legacyToolHref(href){const r=studioRoutes.find(t=>href===studioPath(t.id));if(r)return '/studio/#'+r.id;for(const [id,slug] of Object.entries(tradingSlugs))if(href==='/trading/'+slug+'/')return '/trading/#'+id;return href}
