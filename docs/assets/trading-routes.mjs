// Shared Trading Hub routes and static page metadata.
export const tradingRoutes=Object.freeze([
  {
    "id": "history",
    "slug": "market-history",
    "name": "Market history",
    "short": "Reported sale-price and volume charts",
    "icon": "Chart",
    "description": "View recorded Roblox Limited sale-price and sales-volume history.",
    "instructions": "Enter a Limited asset ID or catalog URL, load the item and choose a date range.",
    "limit": "Missing observations are not zero. Historical figures do not predict future prices."
  },
  {
    "id": "inventory",
    "slug": "public-inventory-viewer",
    "name": "Public Inventory Viewer",
    "short": "Browse visible collectibles and RAP subtotals",
    "icon": "Package",
    "description": "Browse publicly visible Roblox collectible inventories and inspect loaded RAP subtotals.",
    "instructions": "Enter a public username or user ID, load inventory pages and use the local filters.",
    "limit": "Only public data returned by Roblox is shown. Partial inventories are not complete valuations."
  },
  {
    "id": "compare",
    "slug": "limited-comparison",
    "name": "Limited comparison",
    "short": "Inspect public item data",
    "icon": "Compare",
    "description": "Compare public Roblox Limited item records and available RAP and resale information.",
    "instructions": "Enter an asset ID or catalog URL for each item and inspect the returned data.",
    "limit": "Missing or stale figures are explicitly marked; RAP is not an independent valuation."
  },
  {
    "id": "trade",
    "slug": "trade-calculator",
    "name": "Trade calculator",
    "short": "Compare RAP and Robux totals",
    "icon": "Calculator",
    "description": "Calculate arithmetic differences between two Roblox Limited trade lists.",
    "instructions": "Add the items and enter the Robux amounts for each side to compare their totals.",
    "limit": "Arithmetic only. No recommendation to accept a trade and no trade execution."
  },
  {
    "id": "resale",
    "slug": "resale-calculator",
    "name": "Resale calculator",
    "short": "Estimate proceeds with a chosen fee",
    "icon": "Wallet",
    "description": "Calculate estimated Robux proceeds for a manually entered resale price and fee.",
    "instructions": "Enter the gross amount and the fee shown for the transaction.",
    "limit": "The entered fee is an assumption; actual platform fees may differ."
  },
  {
    "id": "watch",
    "slug": "watchlist",
    "name": "Watchlist",
    "short": "Save items on this device",
    "icon": "Bookmark",
    "description": "Keep a local list of Roblox Limited items and manually refresh public records.",
    "instructions": "Add an asset ID or catalog URL, then use the individual refresh control when needed.",
    "limit": "Stored on this device only; no background refresh or price alerts."
  },
  {
    "id": "journal",
    "slug": "trade-journal",
    "name": "Trade journal",
    "short": "Keep private notes",
    "icon": "History",
    "description": "Record private Roblox trade notes locally without linking an account.",
    "instructions": "Enter a title and notes, then save them on this device.",
    "limit": "Notes are not verified transaction records. Never enter credentials or account secrets."
  },
  {
    "id": "rap-change",
    "slug": "rap-change",
    "name": "RAP Change Calculator",
    "short": "Compare two recorded RAP figures",
    "icon": "Chart",
    "description": "Calculate the difference between two manually entered historical RAP observations.",
    "instructions": "Enter an earlier recorded RAP and a later recorded RAP. Review the difference and percentage change.",
    "limit": "Historical arithmetic only; no forecast or trading recommendation."
  },
  {
    "id": "inventory-file",
    "slug": "inventory-file-analyzer",
    "name": "Inventory File Analyzer",
    "short": "Inspect exported inventory data locally",
    "icon": "Package",
    "description": "Analyze an exported RoProfile public inventory JSON file without uploading it.",
    "instructions": "Paste or import an inventory JSON export. Review unique assets, loaded copies and known RAP coverage.",
    "limit": "Missing RAP remains unknown. Imported files may be incomplete or stale."
  },
  {
    "id": "id-list",
    "slug": "limited-id-list",
    "name": "Limited ID List",
    "short": "Clean and deduplicate asset identifiers",
    "icon": "Asset",
    "description": "Normalize Roblox asset IDs and catalog links into a unique local list.",
    "instructions": "Paste IDs or official catalog links separated by whitespace or commas, then normalize the list.",
    "limit": "Identifiers are parsed locally. Item existence and Limited status are not verified."
  }
]);
export function tradingPath(id){const route=tradingRoutes.find(t=>t.id===id);return route?'/trading/'+route.slug+'/':null}
