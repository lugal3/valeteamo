export function detectCapabilities(gl){
 const precision=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT);
 return {depthTexture:!!gl.getExtension('WEBGL_depth_texture'),stencil:!!gl.getContextAttributes()?.stencil,maxTextureSize:gl.getParameter(gl.MAX_TEXTURE_SIZE),maxAttributes:gl.getParameter(gl.MAX_VERTEX_ATTRIBS),highPrecision:!!precision?.precision,timerQuery:gl.getExtension('EXT_disjoint_timer_query')};
}
