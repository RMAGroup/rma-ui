// INVARIANT(roleGateRules.test.ts): the package never names a role. It gets access only through
// `configureRmaUi({ access })` and `Button operationName`, so this fails a `requiredRoles` prop or a
// quoted role literal (the RoleCode value or its policy spelling) in src/lib, test files excepted.
// Comments are not stripped: a string-unaware stripper can hide real code, so reword a comment that
// quotes a role. The apps keep the checks that read their own SDL, nav and routes.

export interface Violation {
  file: string;
  line: number;
  message: string;
}

// WHY: a fixed copy of the RoleCode enum in ship-client schema/ship.graphql. The check cannot read an app
// file, so a new role in either app is added here.
const SHIP_ROLE_CODES = [
  'ADMIN',
  'OPERATOR',
  'CURRENCY_ADMIN',
  'CUSTOM_REPORTS',
  'EMAIL_ADMIN',
  'FREIGHT_TARIFF_ADMIN',
  'LOCATION_ADMIN',
  'ORGANIZATION_ADMIN',
  'SIMPLE_REPORT_ADMIN',
  'USER_ACCOUNT_ADMIN',
  'JOB_COST_VIEWER',
  'REFERENCE_DATA_VIEWER',
  'REFERENCE_DATA_ADMIN',
  'TRACK_TRACE_VIEW_ALL',
  'FREIGHT_TARIFF_VIEWER',
  'TRACK_TRACE_VIEW_PUBLISHED',
];

// WHY: a fixed copy of the RoleCode enum in vp-client schema/vp.graphql, kept here for the same reason.
const VP_ROLE_CODES = [
  'VENDOR_REQUESTER',
  'VENDOR_AUTHORIZER',
  'VENDOR_COMPANY_AUTHORIZER',
  'VENDOR_EDITOR',
  'REFERENCE_DATA_ADMIN',
  'USER_ACCOUNT_ADMIN',
];

export const ROLE_CODES: readonly string[] = [...new Set([...SHIP_ROLE_CODES, ...VP_ROLE_CODES])];

export function policyName(roleCode: string): string {
  return roleCode
    .toLowerCase()
    .split('_')
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join('');
}

export function isCheckedPath(path: string): boolean {
  const p = path.replace(/\\/g, '/');
  return p.startsWith('src/lib/') && /\.(ts|svelte)$/.test(p) && !/\.test(\.\w+)?\.ts$/.test(p);
}

export function scanSource(file: string, source: string, roleCodes: readonly string[] = ROLE_CODES): Violation[] {
  const out: Violation[] = [];
  const names = roleCodes.flatMap((c) => [c, policyName(c)]);
  const literal = new RegExp(`(['"\`])(?:${names.join('|')})\\1`);

  source.split('\n').forEach((text, i) => {
    if (/\brequiredRoles\b/.test(text)) {
      out.push({ file, line: i + 1, message: '`requiredRoles` is not allowed - name the operation instead (Button operationName)' });
    }
    const hit = literal.exec(text);
    if (hit) {
      out.push({ file, line: i + 1, message: `hand-typed role ${hit[0]} - the package takes access from configureRmaUi({ access }), never a role` });
    }
  });
  return out;
}
