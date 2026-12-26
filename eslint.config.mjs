// 最小 ESLint flat config（2026-12-27 新增，此前仓库无 lint 配置）。
// 只启用 Vue essential + TypeScript 推荐规则，不做代码风格强制，避免一次性大改存量代码。
// 首次使用前需先执行 npm install（eslint / eslint-plugin-vue /
// @vue/eslint-config-typescript 已写入 devDependencies，但尚未安装到 node_modules），
// 然后运行 npm run lint。存量代码若报大量问题，先按 error 优先、warn 逐步清理。
import pluginVue from 'eslint-plugin-vue';
import vueTsEslintConfig from '@vue/eslint-config-typescript';

export default [
  {
    ignores: ['dist/**', 'node_modules/**'],
  },
  ...pluginVue.configs['flat/essential'],
  ...vueTsEslintConfig(),
  {
    rules: {
      // 存量页面多为单字组件名（如 Dashboard、Login），不强制多字命名
      'vue/multi-word-component-names': 'off',
      // 存量纯 JS 的 SFC（siteNavigation / CommentArea / quartz）尚未迁移 TS，不强制 lang="ts"
      'vue/block-lang': 'off',
      // 存量接口层大量使用 any，先关闭以免 lint 被淹没；新代码应尽量写具体类型
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': 'warn',
    },
  },
];
