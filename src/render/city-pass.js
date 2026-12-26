 let uTf=gl.getUniformLocation(world,'transformXY'),uPivot=gl.getUniformLocation(world,'pivot'),uClock=gl.getUniformLocation(world,'tick');
 // 0: V10 draws people itself, 1: only collect people for the crowd renderer, 2: draw everything except people
 let castMode=0,mirrorNow=false;
 let clock=0,lastDraw=0;const still=location.hash==='#still';
 const renderBatch=(start,n)=>gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,start*4);
 const feetLoc=gl.getUniformLocation(world,'feet[0]'),nearbyFeet=new Float32Array(12);
 let footIndex=0;
