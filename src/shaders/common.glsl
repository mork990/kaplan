const vec3 light=normalize(vec3(-.694,.404,.627));
vec3 project(vec3 p){p.x-=97.;vec3 r=normalize(cross(light,vec3(0,0,1)));return vec3(dot(r,p)/414.,dot(cross(r,light),p)/353.,-dot(light,p)/500.);}