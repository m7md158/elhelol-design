/* Tiny template runtime for the TSI site.
   Renders <template id="tpl"> with values from Component.renderVals(), and
   re-renders in place (keeping elements such as the video and carousels) on setState. */
(function () {
  'use strict';
  var comp = null, queued = false;
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  var ONLY = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;

  function lookup(path, scope) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var parts = path.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function interp(str, scope) {
    var m = str.match(ONLY);
    if (m) return lookup(m[1], scope);
    return str.replace(HOLE, function (_, p) { var v = lookup(p, scope); return v == null ? '' : String(v); });
  }

  function build(node, scope, out) {
    if (node.nodeType === 3) {
      if (node.data.indexOf('{{') === -1) { out.push(document.createTextNode(node.data)); return; }
      var t = interp(node.data, scope);
      out.push(document.createTextNode(t == null ? '' : String(t)));
      return;
    }
    if (node.nodeType !== 1) return;
    var tag = node.localName;
    if (tag === 'sc-for') {
      var list = interp(node.getAttribute('list') || '', scope) || [];
      var as = node.getAttribute('as') || 'item';
      for (var i = 0; i < list.length; i++) {
        var s = Object.create(scope); s[as] = list[i]; s.$index = i;
        for (var c = node.firstChild; c; c = c.nextSibling) build(c, s, out);
      }
      return;
    }
    if (tag === 'sc-if') {
      if (interp(node.getAttribute('value') || '', scope)) for (var d = node.firstChild; d; d = d.nextSibling) build(d, scope, out);
      return;
    }
    var el = node.namespaceURI && node.namespaceURI !== 'http://www.w3.org/1999/xhtml'
      ? document.createElementNS(node.namespaceURI, node.tagName)
      : document.createElement(tag);
    for (var a = 0; a < node.attributes.length; a++) {
      var n = node.attributes[a].name, v = node.attributes[a].value;
      if (/^on[a-z]+$/i.test(n) && v.indexOf('{{') !== -1) { (el.__h || (el.__h = {}))[n.slice(2).toLowerCase()] = interp(v, scope); continue; }
      if (n === 'ref') { el.__ref = interp(v, scope); continue; }
      if (n.indexOf('hint-') === 0) continue;
      var val = v.indexOf('{{') !== -1 ? interp(v, scope) : v;
      if (val === false || val == null) continue;
      el.setAttribute(n, val === true ? '' : String(val));
    }
    var kids = [];
    for (var k = node.firstChild; k; k = k.nextSibling) build(k, scope, kids);
    for (var j = 0; j < kids.length; j++) el.appendChild(kids[j]);
    out.push(el);
  }

  function bind(el) {
    if (!el.__h) return;
    el.__bound = el.__bound || {};
    Object.keys(el.__h).forEach(function (ev) {
      if (el.__bound[ev]) return;
      el.__bound[ev] = true;
      el.addEventListener(ev, function (e) { var f = el.__h && el.__h[ev]; if (typeof f === 'function') f(e); });
    });
  }
  function attach(root) {
    var walk = [root];
    while (walk.length) {
      var el = walk.pop();
      if (el.nodeType !== 1) continue;
      bind(el);
      if (el.localName === 'video' && el.hasAttribute('muted')) { el.muted = true; var p = el.play && el.play(); if (p && p.catch) p.catch(function () {}); }
      if (typeof el.__ref === 'function' && !el.__refDone) { el.__refDone = true; el.__ref(el); }
      for (var c = el.firstChild; c; c = c.nextSibling) walk.push(c);
    }
  }

  function morph(parent, fresh) {
    var old = Array.prototype.slice.call(parent.childNodes);
    var added = [];
    for (var i = 0; i < fresh.length; i++) {
      var n = fresh[i], o = old[i];
      if (!o) { parent.appendChild(n); added.push(n); continue; }
      if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) { parent.replaceChild(n, o); added.push(n); continue; }
      if (o.nodeType === 3) { if (o.data !== n.data) o.data = n.data; continue; }
      if (o.nodeType !== 1) continue;
      var keep = o.localName === 'div' && o.classList.contains('is-dragging');
      for (var a = o.attributes.length - 1; a >= 0; a--) { var an = o.attributes[a].name; if (!n.hasAttribute(an)) o.removeAttribute(an); }
      for (var b = 0; b < n.attributes.length; b++) { var bn = n.attributes[b].name, bv = n.attributes[b].value; if (o.getAttribute(bn) !== bv) o.setAttribute(bn, bv); }
      if (keep) o.classList.add('is-dragging');
      o.__h = n.__h; bind(o);
      if (typeof n.__ref === 'function' && !o.__refDone) { o.__refDone = true; added.push(o); o.__ref = n.__ref; }
      morph(o, Array.prototype.slice.call(n.childNodes));
    }
    for (var r = old.length - 1; r >= fresh.length; r--) parent.removeChild(old[r]);
    added.forEach(attach);
  }

  function render() {
    var tpl = document.getElementById('tpl'), app = document.getElementById('app');
    var scope = comp.renderVals();
    var kids = [];
    for (var c = tpl.content.firstChild; c; c = c.nextSibling) build(c, scope, kids);
    morph(app, kids);
  }

  window.DCLogic = function DCLogic(props) { this.props = props || {}; this.state = {}; };
  window.DCLogic.prototype.setState = function (patch) {
    var next = typeof patch === 'function' ? patch(this.state) : patch;
    this.state = Object.assign({}, this.state, next);
    if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; render(); }); }
  };
  window.TSI = {
    mount: function (Component, props) {
      comp = new Component(props || {});
      render();
      if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
    }
  };
})();
