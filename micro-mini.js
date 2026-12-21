// src/JsonParse.ts
function jsonParse(obj, cbFunc) {
  function _jsonParse(path, key, value) {
    let path2 = key ? path + "/" + key : path;
    path2 = path2.replace("/[", "[");
    if (Array.isArray(value)) {
      for (let n = 0; n < value.length; n++) {
        _jsonParse(path2, "[" + n + "]", value[n]);
      }
    } else if (typeof value === "object") {
      cbFunc(path2, "", "");
      Object.getOwnPropertyNames(value).forEach((k) => _jsonParse(path2, k, value[k]));
    } else {
      cbFunc(path, key, String(value));
    }
  }
  _jsonParse("", "", obj);
}

// src/utils.ts
function toBool(s) {
  if (!s) {
    return false;
  }
  switch (s.toLowerCase().trim()) {
    case "true":
    case "yes":
      return true;
    case "false":
    case "no":
    case "0":
    case null:
      return false;
    default:
      return Boolean(s);
  }
}
function setAttr(el, name, value) {
  if (el && el.getAttribute(name) !== value) {
    el.setAttribute(name, value);
  }
}
function debounce(func, wait = 20) {
  let timer;
  return function() {
    if (timer) {
      clearTimeout(timer);
    }
    timer = window.setTimeout(() => {
      timer = 0;
      func();
    }, wait);
  };
}
function getHashParams(defaults) {
  const params = { ...defaults };
  window.location.hash.substring(1).split("&").forEach(function(p) {
    const pa = p.split("=");
    params[pa[0]] = pa[1];
  });
  return params;
}
function createHTMLElement(parentNode, tag, attr, beforeNode = null) {
  const o = document.createElement(tag);
  if (attr) {
    for (const a in attr) {
      o.setAttribute(a, attr[a]);
    }
  }
  if (parentNode) {
    if (beforeNode) {
      parentNode.insertBefore(o, beforeNode);
    } else {
      parentNode.appendChild(o);
    }
  }
  return o;
}
async function fetchJSON(url, options) {
  const p = fetch(url, options).then((raw) => raw.json());
  return p;
}
async function fetchText(url, options) {
  const p = fetch(url, options).then((raw) => raw.text());
  return p;
}
export {
  createHTMLElement,
  debounce,
  fetchJSON,
  fetchText,
  getHashParams,
  jsonParse,
  setAttr,
  toBool
};
