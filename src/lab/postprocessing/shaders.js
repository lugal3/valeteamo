export const VERTEX=`attribute vec2 aPosition;varying vec2 vUV;void main(){vUV=aPosition*.5+.5;gl_Position=vec4(aPosition,0.,1.);}`;
export const COPY=`precision mediump float;varying vec2 vUV;uniform sampler2D uSource;void main(){gl_FragColor=texture2D(uSource,vUV);}`;
