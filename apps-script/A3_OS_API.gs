/**
 * A3 OS — Secure Web API for the external React dashboard.
 * Add this file to the SAME Apps Script project that contains Phase 02.
 *
 * Required Script Property:
 *   A3_API_SECRET = a long random secret also stored in Vercel
 *
 * Deploy the Apps Script project as a Web App:
 *   Execute as: Me
 *   Who has access: Anyone
 *
 * The endpoint is public at the network layer, but every POST request must
 * carry a timestamped HMAC signature. Requests are signed by the Vercel
 * serverless proxy, never by browser JavaScript.
 */

var A3_API = {
  VERSION: '1.0.0',
  MAX_CLOCK_SKEW_MS: 5 * 60 * 1000,
  NONCE_TTL_SECONDS: 600,
  MAX_REQUEST_JSON_LENGTH: 100000,
  DEFAULT_PAGE_SIZE: 25,
  MAX_PAGE_SIZE: 100
};

function doGet() {
  return a3ApiJson_({
    ok: true,
    service: 'A3 OS API',
    version: A3_API.VERSION,
    time: new Date().toISOString()
  });
}

function doPost(event) {
  try {
    var envelope = a3ApiParseEnvelope_(event);
    a3ApiVerifyEnvelope_(envelope);

    var request = JSON.parse(envelope.requestJson);
    var response = a3ApiDispatch_(request);

    return a3ApiJson_({
      ok: true,
      data: response,
      requestId: envelope.nonce,
      serverTime: new Date().toISOString()
    });
  } catch (error) {
    console.error('A3 API error: ' + a3ApiErrorMessage_(error));
    return a3ApiJson_({
      ok: false,
      error: a3ApiPublicError_(error),
      serverTime: new Date().toISOString()
    });
  }
}

function a3ApiParseEnvelope_(event) {
  if (!event || !event.postData || !event.postData.contents) {
    throw new Error('INVALID_REQUEST: Missing request body.');
  }

  var envelope;
  try {
    envelope = JSON.parse(event.postData.contents);
  } catch (error) {
    throw new Error('INVALID_REQUEST: Request body must be valid JSON.');
  }

  if (!envelope || typeof envelope !== 'object') {
    throw new Error('INVALID_REQUEST: Invalid envelope.');
  }

  if (!/^\d{13}$/.test(String(envelope.timestamp || ''))) {
    throw new Error('UNAUTHORIZED: Invalid timestamp.');
  }

  if (!/^[a-zA-Z0-9-]{16,80}$/.test(String(envelope.nonce || ''))) {
    throw new Error('UNAUTHORIZED: Invalid nonce.');
  }

  if (!/^[a-f0-9]{64}$/i.test(String(envelope.signature || ''))) {
    throw new Error('UNAUTHORIZED: Invalid signature format.');
  }

  if (typeof envelope.requestJson !== 'string' || !envelope.requestJson) {
    throw new Error('INVALID_REQUEST: Missing request payload.');
  }

  if (envelope.requestJson.length > A3_API.MAX_REQUEST_JSON_LENGTH) {
    throw new Error('INVALID_REQUEST: Request payload is too large.');
  }

  return {
    timestamp: String(envelope.timestamp),
    nonce: String(envelope.nonce),
    signature: String(envelope.signature).toLowerCase(),
    requestJson: envelope.requestJson
  };
}

function a3ApiVerifyEnvelope_(envelope) {
  var secret = PropertiesService.getScriptProperties().getProperty('A3_API_SECRET');
  if (!secret || secret.length < 32) {
    throw new Error('SERVER_CONFIGURATION: A3_API_SECRET is missing or too short.');
  }

  var requestTime = Number(envelope.timestamp);
  if (Math.abs(Date.now() - requestTime) > A3_API.MAX_CLOCK_SKEW_MS) {
    throw new Error('UNAUTHORIZED: Request timestamp expired.');
  }

  var cache = CacheService.getScriptCache();
  var nonceKey = 'a3-api-nonce-' + envelope.nonce;
  if (cache.get(nonceKey)) {
    throw new Error('UNAUTHORIZED: Request nonce has already been used.');
  }

  var message = envelope.timestamp + '.' + envelope.nonce + '.' + envelope.requestJson;
  var expected = a3ApiHmacHex_(message, secret);

  if (!a3ApiConstantTimeEqual_(expected, envelope.signature)) {
    throw new Error('UNAUTHORIZED: Signature verification failed.');
  }

  cache.put(nonceKey, '1', A3_API.NONCE_TTL_SECONDS);
}

function a3ApiHmacHex_(message, secret) {
  var bytes = Utilities.computeHmacSha256Signature(message, secret);
  return bytes.map(function(byte) {
    var value = byte < 0 ? byte + 256 : byte;
    return ('0' + value.toString(16)).slice(-2);
  }).join('');
}

function a3ApiConstantTimeEqual_(left, right) {
  left = String(left || '');
  right = String(right || '');
  if (left.length !== right.length) return false;

  var difference = 0;
  for (var i = 0; i < left.length; i++) {
    difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }
  return difference === 0;
}

function a3ApiDispatch_(request) {
  if (!request || typeof request !== 'object') {
    throw new Error('INVALID_REQUEST: Request must be an object.');
  }

  var action = String(request.action || '');
  var payload = request.payload && typeof request.payload === 'object'
    ? request.payload
    : {};

  if (action === 'health') return a3ApiHealth_();
  if (action === 'dashboard.overview') return a3ApiDashboardOverview_(payload);
  if (action === 'orders.list') return a3ApiOrdersList_(payload);
  if (action === 'orders.get') return a3ApiOrderDetail_(payload);
  if (action === 'sync.status') return a3ApiSyncStatus_();
  if (action === 'sync.orders') return a3ApiRunOrdersSync_();
  if (action === 'sync.catalog') return a3ApiRunCatalogSync_();

  throw new Error('NOT_FOUND: Unknown API action.');
}

function a3ApiHealth_() {
  return {
    status: 'healthy',
    apiVersion: A3_API.VERSION,
    setupComplete:
      PropertiesService.getScriptProperties().getProperty('A3_SETUP_COMPLETE') === 'true'
  };
}

function a3ApiDashboardOverview_(payload) {
  a3ApiRequireSetup_();

  var range = a3ApiNormalizeRange_(payload);
  var allOrders = a3ApiReadTable_('Shopify_Orders');
  var products = a3ApiReadTable_('Shopify_Products');
  var variants = a3ApiReadTable_('Shopify_Variants');
  var inventory = a3ApiReadTable_('Shopify_Inventory');

  var orders = allOrders.filter(function(order) {
    var key = a3ApiCairoDateKey_(order.created_at);
    return key && key >= range.start && key <= range.end;
  });

  orders.sort(function(a, b) {
    return String(b.created_at).localeCompare(String(a.created_at));
  });

  var bookedRevenue = a3ApiSum_(orders, 'current_total');
  var reportedReceived = a3ApiSum_(orders, 'total_received_shopify');
  var orderCount = orders.length;
  var inventorySummary = a3ApiInventorySummary_(inventory);

  return {
    generatedAt: new Date().toISOString(),
    currency: 'EGP',
    timezone: 'Africa/Cairo',
    range: range,
    metrics: {
      totalOrders: orderCount,
      bookedRevenue: bookedRevenue,
      shopifyReportedReceived: reportedReceived,
      averageOrderValue: orderCount ? bookedRevenue / orderCount : 0,
      discounts: a3ApiSum_(orders, 'current_discounts'),
      refunds: a3ApiSum_(orders, 'total_refunded_shopify'),
      paidOrders: a3ApiCountBy_(orders, 'financial_status', ['PAID', 'PARTIALLY_REFUNDED']),
      fulfilledOrders: a3ApiCountBy_(orders, 'fulfillment_status', ['FULFILLED']),
      cancelledOrders: orders.filter(function(order) { return Boolean(order.cancelled_at); }).length,
      activeProducts: products.filter(function(product) {
        return a3ApiPresent_(product) && String(product.status).toUpperCase() === 'ACTIVE';
      }).length,
      totalVariants: variants.filter(a3ApiPresent_).length,
      inventoryAvailable: inventorySummary.available,
      inventoryOnHand: inventorySummary.onHand,
      inventoryCommitted: inventorySummary.committed,
      shopifyOutOfStock: inventorySummary.outOfStock
    },
    dailySeries: a3ApiDailySeries_(orders, range),
    recentOrders: orders.slice(0, 20).map(a3ApiPublicOrder_),
    syncStatus: a3ApiSyncStatus_(),
    unavailableModules: ['physicalInventory', 'cashFlow', 'profitability', 'shipping', 'marketing'],
    notes: [
      'Shopify reported received is not confirmed business cash.',
      'Physical inventory, cash flow and profit are unavailable until their ledgers are configured.'
    ]
  };
}

function a3ApiOrdersList_(payload) {
  a3ApiRequireSetup_();

  var page = Math.max(1, Math.floor(Number(payload.page) || 1));
  var pageSize = Math.min(
    A3_API.MAX_PAGE_SIZE,
    Math.max(1, Math.floor(Number(payload.pageSize) || A3_API.DEFAULT_PAGE_SIZE))
  );
  var search = String(payload.search || '').trim().toLowerCase();
  var financialStatus = String(payload.financialStatus || '').trim().toUpperCase();
  var fulfillmentStatus = String(payload.fulfillmentStatus || '').trim().toUpperCase();

  var orders = a3ApiReadTable_('Shopify_Orders').filter(function(order) {
    if (search) {
      var haystack = [order.order_number, order.order_id, order.tags_json]
        .join(' ')
        .toLowerCase();
      if (haystack.indexOf(search) === -1) return false;
    }
    if (financialStatus && String(order.financial_status).toUpperCase() !== financialStatus) {
      return false;
    }
    if (fulfillmentStatus && String(order.fulfillment_status).toUpperCase() !== fulfillmentStatus) {
      return false;
    }
    return true;
  });

  orders.sort(function(a, b) {
    return String(b.created_at).localeCompare(String(a.created_at));
  });

  var total = orders.length;
  var start = (page - 1) * pageSize;

  return {
    page: page,
    pageSize: pageSize,
    total: total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    items: orders.slice(start, start + pageSize).map(a3ApiPublicOrder_)
  };
}

function a3ApiPublicOrder_(order) {
  return {
    orderId: String(order.order_id || ''),
    orderNumber: String(order.order_number || ''),
    createdAt: a3ApiIso_(order.created_at),
    updatedAt: a3ApiIso_(order.updated_at),
    financialStatus: String(order.financial_status || 'UNKNOWN'),
    fulfillmentStatus: String(order.fulfillment_status || 'UNFULFILLED'),
    total: a3ApiNumber_(order.current_total),
    discounts: a3ApiNumber_(order.current_discounts),
    refunded: a3ApiNumber_(order.total_refunded_shopify),
    currency: String(order.currency || 'EGP'),
    cancelled: Boolean(order.cancelled_at)
  };
}

function a3ApiOrderDetail_(payload) {
  a3ApiRequireSetup_();

  var orderId = String(payload.orderId || '').trim();
  if (!orderId) throw new Error('INVALID_REQUEST: orderId is required.');

  var order = a3ApiReadTable_('Shopify_Orders').filter(function(row) {
    return String(row.order_id || '') === orderId;
  })[0];

  if (!order) throw new Error('NOT_FOUND: Order was not found.');

  var items = a3ApiReadTable_('Shopify_Order_Items').filter(function(row) {
    return String(row.order_id || '') === orderId && a3ApiPresent_(row);
  });

  var result = a3ApiPublicOrder_(order);
  result.originalTotal = a3ApiNumber_(order.original_total);
  result.subtotal = a3ApiNumber_(order.current_subtotal);
  result.shipping = a3ApiNumber_(order.current_shipping);
  result.received = a3ApiNumber_(order.total_received_shopify);
  result.outstanding = a3ApiNumber_(order.total_outstanding_shopify);
  result.cancelledAt = a3ApiIso_(order.cancelled_at);
  result.closedAt = a3ApiIso_(order.closed_at);
  result.paymentMethods = a3ApiParseJson_(order.payment_methods_json, []);
  result.tags = a3ApiParseJson_(order.tags_json, []);
  result.tracking = a3ApiParseJson_(order.tracking_json, []);
  result.items = items.map(function(item) {
    return {
      lineId: String(item.line_id || ''),
      title: String(item.title || ''),
      variantTitle: String(item.variant_title || ''),
      sku: String(item.sku || ''),
      quantity: a3ApiNumber_(item.quantity),
      currentQuantity: a3ApiNumber_(item.current_quantity),
      unitPrice: a3ApiNumber_(item.original_unit_price),
      discountedTotal: a3ApiNumber_(item.discounted_total),
      jacketColor: String(item.jacket_color || ''),
      jacketSize: String(item.jacket_size || ''),
      bundleSize: String(item.bundle_size || ''),
      extraSwap: String(item.extra_swap || '')
    };
  });
  return result;
}

function a3ApiParseJson_(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(String(value));
  } catch (error) {
    return fallback;
  }
}

function a3ApiSyncStatus_() {
  var properties = PropertiesService.getScriptProperties();
  return {
    ordersLastSuccess: properties.getProperty('A3_ORDERS_LAST_SUCCESS') || '',
    catalogLastSuccess: properties.getProperty('A3_CATALOG_LAST_SUCCESS') || '',
    ordersInProgress: Boolean(properties.getProperty('A3_ORDERS_SYNC_STATE')),
    catalogInProgress: Boolean(properties.getProperty('A3_CATALOG_SYNC_STATE')),
    automaticOrdersSync: a3ApiHasTrigger_('syncShopifyOrders'),
    automaticCatalogSync: a3ApiHasTrigger_('syncShopifyCatalog')
  };
}

function a3ApiRunOrdersSync_() {
  var result = syncShopifyOrders();
  return {
    status: result.status,
    recordsRead: result.recordsRead || 0,
    recordsWritten: result.recordsWritten || 0,
    message: result.message || ''
  };
}

function a3ApiRunCatalogSync_() {
  var result = syncShopifyCatalog();
  return {
    status: result.status,
    recordsRead: result.recordsRead || 0,
    recordsWritten: result.recordsWritten || 0,
    message: result.message || ''
  };
}

function a3ApiRequireSetup_() {
  if (PropertiesService.getScriptProperties().getProperty('A3_SETUP_COMPLETE') !== 'true') {
    throw new Error('FAILED_PRECONDITION: A3 OS database setup is incomplete.');
  }
}

function a3ApiReadTable_(tableName) {
  var headers = A3_TABLES[tableName];
  if (!headers) throw new Error('SERVER_CONFIGURATION: Unknown table ' + tableName + '.');

  var sheet = getA3Table_(tableName);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  return sheet.getRange(2, 1, lastRow - 1, headers.length).getValues().map(function(row) {
    var result = {};
    headers.forEach(function(header, index) {
      var value = row[index];
      result[header] = value instanceof Date ? value.toISOString() : value;
    });
    return result;
  });
}

function a3ApiNormalizeRange_(payload) {
  var preset = String(payload.preset || 'last7').toLowerCase();
  var timezone = 'Africa/Cairo';
  var now = new Date();
  var today = Utilities.formatDate(now, timezone, 'yyyy-MM-dd');
  var start;
  var end = today;
  var label;

  if (preset === 'today') {
    start = today;
    label = 'Today';
  } else if (preset === 'yesterday') {
    start = Utilities.formatDate(new Date(now.getTime() - 86400000), timezone, 'yyyy-MM-dd');
    end = start;
    label = 'Yesterday';
  } else if (preset === 'month') {
    start = Utilities.formatDate(now, timezone, 'yyyy-MM-01');
    label = 'This month';
  } else if (preset === 'custom') {
    start = String(payload.start || '');
    end = String(payload.end || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) {
      throw new Error('INVALID_REQUEST: Custom dates must use YYYY-MM-DD.');
    }
    if (start > end) throw new Error('INVALID_REQUEST: Start date cannot be after end date.');
    label = 'Custom range';
  } else {
    start = Utilities.formatDate(new Date(now.getTime() - 6 * 86400000), timezone, 'yyyy-MM-dd');
    label = 'Last 7 days';
  }

  return { preset: preset, label: label, start: start, end: end };
}

function a3ApiCairoDateKey_(value) {
  if (!value) return '';
  var date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) return '';
  return Utilities.formatDate(date, 'Africa/Cairo', 'yyyy-MM-dd');
}

function a3ApiDailySeries_(orders, range) {
  var days = {};
  var cursor = new Date(range.start + 'T12:00:00Z');
  var end = new Date(range.end + 'T12:00:00Z');
  var count = 0;

  while (cursor <= end && count < 370) {
    var key = Utilities.formatDate(cursor, 'UTC', 'yyyy-MM-dd');
    days[key] = { date: key, orders: 0, revenue: 0 };
    cursor = new Date(cursor.getTime() + 86400000);
    count++;
  }

  orders.forEach(function(order) {
    var key = a3ApiCairoDateKey_(order.created_at);
    if (!days[key]) return;
    days[key].orders += 1;
    days[key].revenue += a3ApiNumber_(order.current_total);
  });

  return Object.keys(days).sort().map(function(key) { return days[key]; });
}

function a3ApiInventorySummary_(rows) {
  var byVariant = {};
  var available = 0;
  var onHand = 0;
  var committed = 0;

  rows.filter(a3ApiPresent_).forEach(function(row) {
    var quantity = a3ApiNumber_(row.available);
    available += quantity;
    onHand += a3ApiNumber_(row.on_hand);
    committed += a3ApiNumber_(row.committed);
    var key = String(row.variant_id || row.inventory_item_id || row.inventory_record_id || '');
    if (key) byVariant[key] = (byVariant[key] || 0) + quantity;
  });

  return {
    available: available,
    onHand: onHand,
    committed: committed,
    outOfStock: Object.keys(byVariant).filter(function(key) { return byVariant[key] <= 0; }).length
  };
}

function a3ApiPresent_(row) {
  return row.is_present !== false && String(row.is_present).toLowerCase() !== 'false';
}

function a3ApiCountBy_(rows, field, acceptedValues) {
  return rows.filter(function(row) {
    return acceptedValues.indexOf(String(row[field] || '').toUpperCase()) !== -1;
  }).length;
}

function a3ApiSum_(rows, field) {
  return rows.reduce(function(total, row) {
    return total + a3ApiNumber_(row[field]);
  }, 0);
}

function a3ApiNumber_(value) {
  var number = Number(value);
  return isFinite(number) ? number : 0;
}

function a3ApiIso_(value) {
  if (!value) return '';
  var date = value instanceof Date ? value : new Date(value);
  return isNaN(date.getTime()) ? '' : date.toISOString();
}

function a3ApiHasTrigger_(handlerName) {
  return ScriptApp.getProjectTriggers().some(function(trigger) {
    return trigger.getHandlerFunction() === handlerName;
  });
}

function a3ApiJson_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function a3ApiPublicError_(error) {
  var message = a3ApiErrorMessage_(error);
  var separator = message.indexOf(':');
  var code = separator > 0 ? message.slice(0, separator) : 'INTERNAL';
  var detail = separator > 0 ? message.slice(separator + 1).trim() : 'Request failed.';

  if (['INVALID_REQUEST', 'UNAUTHORIZED', 'NOT_FOUND', 'FAILED_PRECONDITION'].indexOf(code) === -1) {
    code = 'INTERNAL';
    detail = 'The server could not complete the request.';
  }

  return { code: code, message: detail };
}

function a3ApiErrorMessage_(error) {
  if (!error) return 'Unknown error';
  return String(error.message || error);
}
