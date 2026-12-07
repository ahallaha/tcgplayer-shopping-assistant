chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.contentScriptQuery === "queryState") {
    fetchSellerLocation(request.url)
      .then(sendResponse)
      .catch((error) => {
        console.log(error)
        sendResponse(null)
      })
    return true
  }
})

async function fetchSellerLocation(url) {
  const sellerUrl = new URL(url)
  if (
    sellerUrl.origin === "https://store.tcgplayer.com" &&
    sellerUrl.pathname === "/help/shopdirect"
  ) {
    return "Location: Direct"
  }

  const sellerKey = sellerUrl.pathname.match(
    /^\/(?:sellerfeedback|sellers\/[^/]+)\/([a-f0-9]{8})(?:\/|$)/i
  )
  if (!sellerKey) {
    return null
  }

  // Seller pages load this metadata with JavaScript; their HTML has no location.
  const response = await fetch(
    `https://infinite-api.tcgplayer.com/sm/seller/${sellerKey[1]}`
  )
  if (!response.ok) {
    return null
  }
  const seller = await response.json()
  const state = seller.addressTerritory?.trim()
  return state ? `Location: ${state}` : null
}
