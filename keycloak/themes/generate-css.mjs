// Sinh bảng màu cho trang đăng nhập từ đúng file theme của app:
//   node --experimental-strip-types keycloak/themes/generate-css.mjs
import { writeFileSync } from 'node:fs';
import { THEMES, themeVars } from '../../frontend/src/app/core/themes.ts';

const css = THEMES.flatMap((def) =>
  ['light', 'dark'].map((mode) => {
    const vars = Object.entries(themeVars(def, mode === 'dark'))
      .map(([name, value]) => `  ${name}: ${value};`)
      .join('\n');
    return `html[data-theme='${def.id}'][data-mode='${mode}'] {\n  color-scheme: ${mode};\n${vars}\n}`;
  }),
).join('\n');
writeFileSync(
  new URL('./classadmin/login/resources/css/themes.css', import.meta.url),
  `/* Tự sinh từ frontend/src/app/core/themes.ts, đừng sửa tay. */\n${css}\n`,
);
