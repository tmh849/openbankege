import { FlatCompat } from '@eslint/eslintrc'
const config = [
  { ignores: ['.next/**','next-env.d.ts','playwright-report/**','test-results/**'] },
  ...new FlatCompat().extends('next/core-web-vitals','next/typescript')
]
export default config
