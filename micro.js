// src/microRegistry.ts
var MicroRegistry = class {
  /** Templates Container Object */
  _tco = null;
  _registry = {};
  // all registered mixins by name.
  _state = 1 /* PREP */;
  /// A list with all objects that are attached to any behavior
  _unloadedList = [];
  List = [];
  constructor() {
    this._state = 2 /* INIT */;
    window.addEventListener("DOMContentLoaded", this.init.bind(this));
  }
  // extend the element by the registered behavior mixin.
  // The "u-is" attribute specifies what mixin should be used.
  attach(elem) {
    if (this._state === 3 /* LOADED */) {
      const cn = elem.getAttribute("u-is");
      if (cn) {
        const bc = this._registry[cn];
        if (bc) {
          this.loadBehavior(elem, bc);
        }
      }
    } else {
      this._unloadedList.push(elem);
    }
  }
  // attach()
  /**
   * replace placeholders like ${name} with the corresponding value in text nodes and attributes.
   * @param {Node} obj
   * @param {Object} props
   */
  _setPlaceholders(obj, props) {
    function fill(val) {
      Object.getOwnPropertyNames(props).forEach((p) => val = val.replace(new RegExp("\\$\\{" + p + "\\}", "g"), props[p]));
      return val;
    }
    if (props) {
      if (obj.nodeType === Node.TEXT_NODE) {
        if (obj.textContent) {
          obj.textContent = fill(obj.textContent);
        }
      } else if (obj.nodeType === Node.ELEMENT_NODE) {
        const attr = obj.attributes;
        for (let i = 0; i < attr.length; i++) {
          const v = attr[i].value;
          if (v.indexOf("${") >= 0) {
            if (!obj[attr[i].name]) {
              obj.setAttribute(attr[i].name, fill(v));
            } else if (obj[attr[i].name].baseVal !== void 0) {
              obj[attr[i].name].baseVal = fill(v);
            } else {
              obj.setAttribute(attr[i].name, fill(v));
            }
          }
        }
        obj.childNodes.forEach((c) => {
          this._setPlaceholders(c, props);
        });
      }
    }
  }
  // _setPlaceholders
  // verify that element is not hidden by styles and scrolled into the visible area.
  isVisible(el) {
    let vis = false;
    if (el.offsetWidth > 0 && el.offsetHeight > 0) {
      const rect = el.getBoundingClientRect();
      vis = rect.top <= window.innerHeight && rect.bottom >= 0;
    }
    return vis;
  }
  // isVisible()
  // load the image when image is visible
  loadDataImage(imgElem) {
    if (imgElem.dataset["src"] && this.isVisible(imgElem)) {
      imgElem.src = imgElem.dataset["src"];
    }
  }
  /**
   * Insert a new control based on a template into the root object and activate behavior.
   * @param {HTMLObjectElement} root parent object for the new control
   * @param {string} controlName
   * @param {Object} props
   */
  insertTemplate(root, controlName, props) {
    let e = null;
    if (root && controlName && this._tco) {
      const te = this._tco.querySelector('[u-control="' + controlName.toLowerCase() + '"]');
      if (te) {
        e = te.cloneNode(true);
      }
      if (e) {
        e.params = props;
        this._setPlaceholders(e, props);
        root.appendChild(e);
        root.querySelectorAll("[u-is]").forEach((el) => micro.attach(el));
        this._setPlaceholders(e, props);
        root.querySelectorAll("[data-src]:not([src])").forEach((el) => this.loadDataImage(el));
      }
    }
    return e;
  }
  // insertTemplate()
  getMethods(obj) {
    const fSet = /* @__PURE__ */ new Set();
    do {
      Object.getOwnPropertyNames(obj).filter((item) => typeof obj[item] === "function").forEach((item) => fSet.add(item));
    } while (obj = Object.getPrototypeOf(obj));
    return fSet;
  }
  // getMethods
  // attach events, methods and default-values to a html object (using the english spelling)
  loadBehavior(obj, behavior) {
    const b = behavior;
    const oc = obj;
    if (!obj) {
      console.error("loadBehavior: obj argument is missing.");
    } else if (!behavior) {
      console.error("loadBehavior: behavior argument is missing.");
    } else if (oc._attachedBehavior === behavior) {
    } else {
      for (const a of obj.attributes) {
        if (!obj[a.name]) {
          obj[a.name] = a.value;
        }
      }
      for (const p of this.getMethods(b)) {
        if (p === "on_touchstart") {
          obj.addEventListener(p.substring(3), b[p].bind(obj), { passive: true });
        } else if (p.substring(0, 3) === "on_") {
          obj.addEventListener(p.substring(3), b[p].bind(obj), false);
        } else if (p.substring(0, 2) === "on") {
          obj.addEventListener(p.substring(2), b[p].bind(obj), false);
        } else if (b[p] == null || b[p].constructor !== Function) {
          if (!obj[p]) {
            obj[p] = b[p];
          }
        } else {
          obj[p] = b[p];
        }
      }
      oc._attachedBehavior = behavior;
      if (obj.parentElement !== this._tco) {
        oc.connectedCallback();
        this.List.push(obj);
      }
    }
  }
  // loadBehavior
  // define a micro control mixin in the registry.
  define(name, mixin) {
    this._registry[name] = mixin;
  }
  // defer initialization of controls after DOM is loaded
  init() {
    this._state = 3 /* LOADED */;
    if (!this._tco) {
      this._tco = document.getElementById("u-templates");
    }
    document.querySelectorAll("[u-is]").forEach((el) => micro.attach(el));
    this._unloadedList.forEach((el) => {
      const cn = el.getAttribute("u-is");
      if (cn) {
        const bc = this._registry[cn];
        if (bc) {
          this.loadBehavior(el, bc);
        }
        this.List.push(el);
      }
    });
    this._unloadedList = [];
  }
  // init()
};
var micro = new MicroRegistry();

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

// src/microHub.ts
var MicroHub = class {
  _registrations = {};
  _registrationsId = 0;
  _store = {};
  read(path) {
    const o = this._findStoreObject(this.pPath(path));
    return o[this.pKey(path)];
  }
  write(path, value) {
    const o = this._findStoreObject(this.pPath(path));
    o[this.pKey(path)] = value;
  }
  /**
   * Subscribe to changes in the store using a path expression
   * @param {string} matchPath expression for the registration
   * @param {JsonParseCallback} fCallback
   * @param {boolean} replay
   * @returns {number} number of registration
   */
  subscribe(matchPath, fCallback, replay = false) {
    const h = this._registrationsId;
    const rn = matchPath.toLocaleLowerCase();
    const re = "^" + rn.replace(/(\[|\]|\/|\?)/g, "\\$1").replace(/\*\*/g, "\\S{0,}").replace(/\*/g, "[^/?]*") + "$";
    const newEntry = {
      id: h,
      match: RegExp(re),
      callback: fCallback
    };
    this._registrations[h] = newEntry;
    this._registrationsId++;
    if (replay) {
      jsonParse(
        this._store,
        function(path, key, value) {
          let fullPath = path + (key ? "?" + key : "");
          if (fullPath) {
            fullPath = fullPath.toLocaleLowerCase();
            if (fullPath.match(newEntry.match)) {
              newEntry.callback(path, (key || "").toLowerCase(), value || "");
            }
          }
        }.bind(this)
      );
    }
    return h;
  }
  // subscribe
  /**
   * Cancel a subscription.
   * @param h subscription registration id.
   */
  unsubscribe(h) {
    delete this._registrations[h];
  }
  // unsubscribe
  /**
   * Replay the store data for a specific registration.
   * @param h subscription registration id.
   */
  replay(h) {
    const e = this._registrations[h];
    if (e) {
      jsonParse(
        this._store,
        function(path, key, value) {
          let fullPath = path + (key ? "?" + key : "");
          if (fullPath) {
            fullPath = fullPath.toLocaleLowerCase();
            if (fullPath.match(e.match)) {
              e.callback(path, (key || "").toLowerCase(), value || "");
            }
          }
        }.bind(this)
      );
    }
  }
  // replay
  /**
   * Publish new structured data from an object.
   * @param obj
   */
  publishObj(obj) {
    jsonParse(
      obj,
      function(path, key, value) {
        this.publishValue(path, key ? key.toLowerCase() : "", value ? value : "");
      }.bind(this)
    );
  }
  // publishObj()
  /**
   * Publish a single value using.
   * @param path Path of the value
   * @param key Key of the property
   * @param value Value of the property.
   */
  publishValue(path, key, value) {
    let fullPath = path + (key ? "?" + key : "");
    if (fullPath) {
      if (key) {
        const p = this._findStoreObject(path);
        p[key] = value;
      }
      fullPath = fullPath.toLocaleLowerCase();
      Object.values(this._registrations).forEach((r) => {
        if (fullPath.match(r.match)) {
          r.callback(path, key, value);
        }
      });
    }
  }
  // publish
  _findStoreObject(path) {
    let p = this._store;
    if (path[0] === "/") {
      path = path.substring(1);
    }
    const steps = path.split("/");
    while (steps.length > 0 && p[steps[0]]) {
      p = p[steps[0]];
      steps.shift();
    }
    while (steps.length > 0 && steps[0]) {
      p = p[steps[0]] = {};
      steps.shift();
    }
    return p;
  }
  // _findStoreObject
  // return path to parent object
  pPath(path) {
    if (path[0] === "/") {
      path = path.substring(1);
    }
    const steps = path.split("/");
    const res = steps.slice(0, steps.length - 1).join("/");
    return res;
  }
  // pPath
  // return key in parent object
  pKey(path) {
    const steps = path.split("/");
    const res = steps[steps.length - 1];
    return res;
  }
};
var hub = new MicroHub();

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
  let c, config, fName;
  fName = "/env.json";
  c = JSON.parse(hub.read("env"));
  config = jsonFind(c, id);
  if (!config) {
    fName = "/config.json";
    const r = hub.read("config");
    console.log(r);
    c = JSON.parse(r);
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

// src/micro.ts
var obs = new MutationObserver(function(mutationsList, _observer) {
  for (const mutation of mutationsList) {
    mutation.addedNodes.forEach((n) => {
      const e = n;
      if (e.getAttribute && e.getAttribute("u-is")) {
        micro.attach(n);
      }
    });
  }
});
obs.observe(document, { childList: true, subtree: true });
document.addEventListener("DOMContentLoaded", function() {
  function f() {
    document.querySelectorAll("[data-src]:not([src])").forEach((e) => micro.loadDataImage(e));
  }
  window.addEventListener("scroll", f);
  window.setTimeout(f, 40);
});
export {
  changeConfig,
  createHTMLElement,
  debounce,
  fetchJSON,
  fetchText,
  findConfig,
  getHashParams,
  hub,
  jsonParse,
  micro,
  setAttr,
  toBool
};
