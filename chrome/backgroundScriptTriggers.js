export function fetchSellerData(url, item, sellerName, processSellerData) {
  chrome.runtime.sendMessage(
    { contentScriptQuery: "queryState", url },
    (location) => {
      if (!chrome.runtime.lastError) {
        processSellerData(location, item, sellerName)
      }
    }
  )
}
