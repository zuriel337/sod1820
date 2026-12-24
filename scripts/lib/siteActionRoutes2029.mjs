// Inspect the router as JSX, without mounting components or evaluating application code.
import { parseSync } from 'vite';

function visit(node, inspect, parents = []) {
  if (!node?.type) return;
  inspect(node, parents);
  parents.push(node);
  for (const child of Object.values(node)) {
    if (Array.isArray(child)) {
      for (const item of child) visit(item, inspect, parents);
    } else {
      visit(child, inspect, parents);
    }
  }
  parents.pop();
}

function attribute(element, name) {
  const attr = element.attributes.find(item => item.name?.name === name);
  return attr?.value?.expression ?? attr?.value;
}

function routePaths(expr, parents, pathLists) {
  if (typeof expr?.value === 'string') return [expr.value];
  // The router generates several paths from literal lists or imported public route constants.
  const map = parents.findLast(n => n.type === 'CallExpression' && n.callee.property?.name === 'map');
  const param = map?.arguments[0]?.params?.[0]?.name;
  const list = map?.callee.object;
  const values = list?.type === 'ArrayExpression' ? list.elements.map(n => n?.value) : pathLists[list?.name];
  if (param && Array.isArray(values) && values.every(v => typeof v === 'string')) {
    if (expr?.type === 'Identifier' && expr.name === param) return values;
    if (expr?.type === 'TemplateLiteral' && expr.expressions.length === 1 && expr.expressions[0].name === param) {
      const [before, after] = expr.quasis;
      return values.map(value => before.value.cooked + value + after.value.cooked);
    }
  }
  throw new Error('Unresolved Route path at offset ' + (expr?.start ?? '?'));
}

export function readActionRoutes(source, pathLists) {
  const parsed = parseSync('App2029.jsx', source);
  if (parsed.errors.length) throw new Error(parsed.errors.map(e => e.message).join('\n'));
  const imports = new Map();
  const declarations = new Map();
  for (const statement of parsed.program.body) {
    const decl = statement.declaration ?? statement;
    if (decl.type === 'ImportDeclaration' && decl.source.value.startsWith('.')) {
      for (const spec of decl.specifiers) imports.set(spec.local.name, decl.source.value);
    } else if (decl.type === 'FunctionDeclaration') {
      declarations.set(decl.id.name, decl.body);
    } else if (decl.type === 'VariableDeclaration') {
      for (const item of decl.declarations) declarations.set(item.id.name, item.init);
    }
  }

  const routes = [];
  visit(parsed.program, (node, parents) => {
    if (node.type !== 'JSXOpeningElement' || node.name.name !== 'Route') return;
    // A Route inside another Route carries on its address; with no element of its own, what it shows and what guards it are the outer one's.
    const outer = parents.findLast(n => n.type === 'JSXElement' && n.openingElement !== node && n.openingElement.name.name === 'Route')?.openingElement;
    const own = routePaths(attribute(node, 'path'), parents, pathLists);
    const paths = outer ? routePaths(attribute(outer, 'path'), parents, pathLists).flatMap(base => own.map(path => base + '/' + path)) : own;
    const guards = [];
    const components = new Set();
    const sources = new Set();
    const visited = new Set();
    function addComponent(name) {
      if (!name || visited.has(name)) return;
      visited.add(name);
      if (imports.has(name)) {
        components.add(name);
        sources.add(imports.get(name));
        return;
      }
      const body = declarations.get(name);
      if (!body) return;
      visit(body, child => {
        if (child.type === 'ImportExpression' && child.source.value?.startsWith('.')) {
          if (/^[A-Z]/.test(name)) components.add(name);
          sources.add(child.source.value);
        }
        if (child.type === 'JSXOpeningElement') addComponent(child.name.name);
        if (child.type === 'CallExpression' && child.callee.name === 'lazy' && child.arguments[0]?.type === 'Identifier') {
          components.add(name);
          addComponent(child.arguments[0].name);
        }
      });
    }
    const element = attribute(node, 'element') ?? (outer && attribute(outer, 'element'));
    if (!element) throw new Error('Missing element for Route ' + paths.join(', '));
    visit(element, child => {
      if (child.type !== 'JSXOpeningElement') return;
      const name = child.name.name;
      if (name === 'Locked' || name === 'FramedGate2029') {
        const enabled = key => child.attributes.some(a => a.name?.name === key && attribute(child, key)?.value !== false);
        guards.push({ guard: name, flag: attribute(child, 'flag')?.value ?? null, requireFlag: enabled('requireFlag'), adminView: enabled('allowAdminView') });
      }
      addComponent(name);
    });
    for (const path of paths) routes.push({ path, guards, components: [...components], sources: [...sources] });
  });
  return routes;
}
