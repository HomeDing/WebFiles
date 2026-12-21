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
function jsonFind(obj, path) {
  if (path[0] === "/") {
    path = path.substring(1);
  }
  const steps = path.split("/");
  while (obj && steps.length > 0) {
    const n = steps[0].toLowerCase();
    const p = Object.keys(obj).find((e) => e.toLowerCase() === n);
    obj = p ? obj[p] : void 0;
    steps.shift();
  }
  return obj;
}
function jsonLocate(obj, path) {
  if (path[0] === "/") {
    path = path.substring(1);
  }
  const steps = path.split("/");
  while (obj && steps.length > 0) {
    const n = steps[0];
    const p = Object.keys(obj).find((e) => e.toLowerCase() === n.toLowerCase());
    obj = p ? obj[p] : obj[n] = {};
    steps.shift();
  }
  return obj;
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
function findConfig(id) {
  const datahub = window.datahub;
  if (!datahub || typeof datahub.get !== "function") {
    throw new Error("findConfig requires u-datahub");
  }
  let fName = "/env.json";
  let c = datahub.get("env");
  if (!c) c = {};
  let config = jsonFind(c, id);
  if (!config) {
    fName = "/config.json";
    c = datahub.get("config");
    if (!c) c = {};
    config = jsonLocate(c, id);
  }
  return { fName, config };
}
function changeConfig(id, newConfig) {
  const { fName, config } = findConfig(id);
  for (const n in newConfig) {
    const rn = Object.keys(config).find((e) => e.toLowerCase() === n.toLowerCase());
    if (newConfig[n]) {
      config[rn || n] = newConfig[n];
    } else {
      delete config[n];
    }
  }
  const formData = new FormData();
  formData.append(fName, new Blob([JSON.stringify(config)], { type: "text/html" }), fName);
  fetch("/", { method: "POST", body: formData }).then(function() {
    document.querySelector("u-toast")?.info("saved.");
  });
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
  changeConfig,
  createHTMLElement,
  debounce,
  fetchJSON,
  fetchText,
  findConfig,
  getHashParams,
  jsonParse,
  setAttr,
  toBool
};
