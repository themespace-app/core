import HtmlWebpackPlugin from "html-webpack-plugin";

const parser = { syntax: "typescript", tsx: true };
export default {
  entry: "./src/main.tsx",
  resolve: { extensions: [".tsx", ".ts", ".js"] },
  module: {
    rules: [
      { test: /\.tsx?$/, loader: "swc-loader", options: { jsc: { parser, target: "es2022", transform: { react: { runtime: "automatic" } } } } },
      { test: /\.css$/, use: ["style-loader", "css-loader"] },
    ],
  },
  plugins: [new HtmlWebpackPlugin({ template: "./src/index.html" })],
};
