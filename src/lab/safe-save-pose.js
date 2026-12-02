export function safeSavedPose(p,ground,blocked){
 if(!p||!['x','y','z','yaw','pitch'].every(k=>Number.isFinite(p[k])))return null;
 if(p.x<.5||p.x>11.5||p.z<.5||p.z>11.7||p.y<0||p.y>3.5||Math.abs(p.pitch)>1.1)return null;
 const floor=ground(p.x,p.z,p.y);
 if(!Number.isFinite(floor)||Math.abs(floor-p.y)>.025||blocked(p.x,p.y,p.z))return null;
 return {x:p.x,y:p.y,z:p.z,yaw:Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw)),pitch:p.pitch};
}
