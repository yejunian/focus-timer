import { dev } from "$app/env";
import type { Handle } from "@sveltejs/kit/hooks";

// 개발 중에는 웹 폰트를 받지 않고, 프로덕션 빌드에서만 불러온다.
// prerender할 때도 이 훅을 거치므로 빌드한 HTML의 <head>에 처음부터 들어간다.
const fontLink = dev
  ? ""
  : '<link rel="stylesheet" as="style" crossorigin href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />';

export const handle: Handle = ({ event, resolve }) =>
  resolve(event, {
    transformPageChunk: ({ html }) =>
      html.replace("<!-- font-link -->", fontLink),
  });
