import { readFileSync, readdirSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

// requireAssertions catches tests that run no assertions. These mistakes still call a matcher.
function inspect(file) {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  );
  function visit(node) {
    ts.forEachChild(node, visit);
    if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) return;
    const { expression, name } = node.expression;
    const call =
      ts.isPropertyAccessExpression(expression) && expression.name.text === 'not'
        ? expression.expression
        : expression;
    if (
      !ts.isCallExpression(call) ||
      !ts.isIdentifier(call.expression) ||
      call.expression.text !== 'expect'
    )
      return;
    const [actual] = call.arguments;
    if (!actual) return;
    const expected = node.arguments[0]?.getText();
    const literal =
      ts.isLiteralExpression(actual) ||
      ['true', 'false', 'null', 'undefined'].includes(actual.getText());
    const self =
      ts.isIdentifier(actual) &&
      actual.text === expected &&
      ['toBe', 'toEqual', 'toStrictEqual'].includes(name.text);
    const length = ts.isPropertyAccessExpression(actual) && actual.name.text === 'length';
    const trivialBound =
      length &&
      ((name.text === 'toBeGreaterThanOrEqual' && expected === '0') ||
        (name.text === 'toBeGreaterThan' && expected === '-1'));
    const truthyFallback =
      name.text === 'toBeTruthy' &&
      ts.isBinaryExpression(actual) &&
      actual.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken &&
      (actual.right.kind === ts.SyntaxKind.TrueKeyword ||
        (ts.isStringLiteral(actual.right) && actual.right.text.length > 0));
    if (literal || self || trivialBound || truthyFallback) {
      const { line } = source.getLineAndCharacterOfPosition(node.getStart());
      throw new Error(
        `${file}:${line + 1} — assert an observed result instead of ${node.getText()}`,
      );
    }
  }
  visit(source);
}

export function checkAssertions() {
  const roots = [
    'apps/web',
    'functions',
    'tools/vasl-import',
    ...readdirSync('packages').map((p) => join('packages', p)),
  ];
  for (const root of roots) {
    const dir = join(root, 'test');
    if (!ts.sys.directoryExists(dir)) continue;
    for (const file of readdirSync(dir, { recursive: true })) {
      if (/\.test\.tsx?$/.test(file)) inspect(join(dir, file));
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  checkAssertions();
}
