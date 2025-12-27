import terser from '@rollup/plugin-terser';
import resolve from '@rollup/plugin-node-resolve';
import del from 'rollup-plugin-delete';

const banner = `/*!
* Zoomer – Functional & Physics-Based Pan/Zoom/Rotate library
* @license MIT
* © 2026–present Frank Kudermann @ alphanull
*/`;

const terserOptions = {
    format: {
        // Keep only license/banner comments (/*! ... */), drop everything else
        comments: /^!/
    }
};

export default [
    {
        input: 'src/Zoomer.js',
        output: {
            file: 'dist/Zoomer.min.js',
            format: 'esm',
            sourcemap: false,
            banner
        },
        plugins: [
            del({ targets: 'dist/*' }),
            resolve(),
            terser(terserOptions)
        ]
    },
    {
        input: 'src/Zoomer.js',
        output: {
            file: 'dist/Zoomer.min.cjs',
            format: 'umd',
            name: 'Zoomer',
            sourcemap: false,
            banner
        },
        plugins: [
            resolve(),
            terser(terserOptions)
        ]
    }
];
