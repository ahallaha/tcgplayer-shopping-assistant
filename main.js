import { get, set, onChanged } from "./storage"
import { fetchSellerData } from "./backgroundScriptTriggers"

// Selectors for the elements we read and modify
// Used for checking if product details have been displayed
const productDetailsSelector = ".listing-item"
// Used for reading and modifying seller name text in product list
const sellerNameInProductListSelector = ".seller-info__name"
// Used to get non-direct seller tabs in cart
const cartSectionSelector = "section.tab-content.non-direct-package"
// Used for checking if items from individual sellers in cart have been displayed
// and for reading and modifying individual seller name text in cart
const shippedBySellerSelector = '[data-testid="linkPackageSellerName"]'
// Used to add seller location in product list
const sellerInfoInProductListSelector = ".seller-info"

let undesired = []
let preferred = []
let storageLocations = {}
let settingsLoaded = 0
const pendingLocations = new WeakMap()

get("preferred", (result) => {
  if (result && result.preferred) {
    preferred = result.preferred
      .split(/[,;\n]/)
      .map(cleanupSellerName)
      .filter(Boolean)
  }
  settingsLoaded++
  createObserver()
})

get("undesired", (result) => {
  if (result && result.undesired) {
    undesired = result.undesired
      .split(/[,;\n]/)
      .map(cleanupSellerName)
      .filter(Boolean)
  }
  settingsLoaded++
  createObserver()
})

get("locations", (result) => {
  if (result && result.locations) {
    storageLocations = result.locations
    // Older versions cached failed lookups as Direct.
    for (const sellerName in storageLocations) {
      if (storageLocations[sellerName] === "Location: Direct") {
        delete storageLocations[sellerName]
      }
    }
  }
  settingsLoaded++
  createObserver()
})

onChanged((payload, _) => {
  if (payload.preferred || payload.undesired) {
    location.reload()
  }
})

const mainObserver = new MutationObserver(flagItems)

function flagItems() {
  // Our own label changes should not trigger another pass.
  mainObserver.disconnect()

  if (window.location.href.includes("tcgplayer.com/product")) {
    flagProductItems(document.querySelectorAll(productDetailsSelector))
  }

  if (window.location.href.includes("tcgplayer.com/cart")) {
    flagCartItems(document.querySelectorAll(cartSectionSelector))
  }

  mainObserver.observe(document, {
    childList: true,
    subtree: true,
  })
}

function createObserver() {
  if (settingsLoaded === 3) {
    flagItems()
  }
}

window.onload = createObserver

function flagProductItems(details) {
  for (let item of details) {
    const sellerNameElem = item.querySelector(sellerNameInProductListSelector)
    if (!sellerNameElem || !sellerNameElem.textContent.trim()) {
      continue
    }

    // get good/bad sellers
    const sellerName = sellerNameElem.textContent.replace(/^[✔❌]\s*/, "").trim()

    item.classList.remove("seller-non-grata", "super-seller")
    if (undesired.includes(cleanupSellerName(sellerName))) {
      item.classList.add("seller-non-grata")
      sellerNameElem.textContent = `❌ ${sellerName} `
    } else if (preferred.includes(cleanupSellerName(sellerName))) {
      item.classList.add("super-seller")
      sellerNameElem.textContent = `✔ ${sellerName} `
    }

    // get seller state
    if (!storageLocations[sellerName]) {
      if (sellerNameElem.href && pendingLocations.get(item) !== sellerName) {
        const oldLocation = item.querySelector(".location")
        if (oldLocation) {
          oldLocation.remove()
        }
        pendingLocations.set(item, sellerName)
        fetchSellerData(
          sellerNameElem.href,
          item,
          sellerName,
          processSellerData
        )
      }
    } else {
      addSellerLocation(item, storageLocations[sellerName])
    }
  }
}

// Note: Direct sellers are no longer listed alongside their direct items in your cart
function flagCartItems(indvSellerItems) {
  for (let item of indvSellerItems) {
    const sellerLabel = item.querySelector(shippedBySellerSelector)
    if (!sellerLabel || !sellerLabel.textContent.trim()) {
      continue
    }
    const sellerName = sellerLabel.textContent.replace(/^[✔❌]\s*/, "").trim()

    item.classList.remove("seller-non-grata", "super-seller")
    if (undesired.includes(cleanupSellerName(sellerName))) {
      item.classList.add("seller-non-grata")
      sellerLabel.textContent = `❌${sellerName}`
    } else if (preferred.includes(cleanupSellerName(sellerName))) {
      item.classList.add("super-seller")
      sellerLabel.textContent = `✔${sellerName}`
    }
  }
}

function cleanupSellerName(rawName) {
  return rawName.trim().toLowerCase()
}

function processSellerData(location, item, sellerName) {
  // Keep failed lookups marked so page mutations do not retry them.
  if (!location) {
    return
  }
  storageLocations[sellerName] = location
  set({ locations: storageLocations })
  if (pendingLocations.get(item) === sellerName) {
    pendingLocations.delete(item)
    const sellerNameElem = item.querySelector(sellerNameInProductListSelector)
    if (
      sellerNameElem &&
      sellerNameElem.textContent.replace(/^[✔❌]\s*/, "").trim() === sellerName
    ) {
      addSellerLocation(item, location)
    }
  }
}

function addSellerLocation(item, location) {
  const sellerInfo = item.querySelector(sellerInfoInProductListSelector)
  if (!sellerInfo) {
    return
  }
  let label = sellerInfo.querySelector(".location")
  if (!label) {
    label = document.createElement("span")
    label.className = "location"
    sellerInfo.appendChild(label)
  }
  if (label.textContent !== location) {
    label.textContent = location
  }
}
