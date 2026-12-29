import { ROOM_LIGHTS } from "../data/headquarters-daylight.js";
import { YARD } from "../data/headquarters-yard.js";

// The building has no roof, so its lamps cannot be real lights: they would light the garden too, and three would pay for each
// one on every pixel. Every lit material gets this instead: each room has its own light from a grid of ceiling lamps, which
// spills a little through the doors and windows, and each lamp post lights the ground around it.
const ROOMS = Object.keys(ROOM_LIGHTS).length;
const POSTS = YARD.lampPosts.length;

// Lists of vectors go to the graphics card as one flat list of numbers.
const uniforms = {
  roomRects: { value: new Array(ROOMS * 4).fill(0) },
  roomLights: { value: new Array(ROOMS * 3).fill(0) },
  lampPosts: { value: new Array(POSTS * 2).fill(0) },
  lampPostLight: { value: [0, 0, 0] },
  sunIndoors: { value: [1, 1, 1] },
  lampShare: { value: 0 },
};

const DECLARATIONS = `
uniform vec4 roomRects[ ${ROOMS} ];
uniform vec3 roomLights[ ${ROOMS} ];
uniform vec2 lampPosts[ ${POSTS} ];
uniform vec3 lampPostLight;
uniform vec3 sunIndoors;
uniform float lampShare;

const float SPILL = 1.3;
const float LAMP_GRID = 2.6;
const float POST_REACH = 4.2;

vec4 roomLightAt( const in vec2 place ) {
  vec3 light = vec3( 0.0 );
  float share = 0.0;
  for ( int i = 0; i < ${ROOMS}; i ++ ) {
    vec2 outside = max( max( roomRects[ i ].xy - place, place - roomRects[ i ].zw ), 0.0 );
    float reached = 1.0 - smoothstep( 0.0, SPILL, length( outside ) );
    light += roomLights[ i ] * reached;
    share += reached;
  }
  vec2 fromLamp = ( fract( place / LAMP_GRID ) - 0.5 ) * LAMP_GRID;
  float under = 1.0 - smoothstep( 0.2, LAMP_GRID * 0.7, length( fromLamp ) );
  return vec4( light / max( 1.0, share ) * ( 0.8 + 0.42 * under ), min( 1.0, share ) );
}

vec3 lampPostsAt( const in vec2 place ) {
  float reached = 0.0;
  for ( int i = 0; i < ${POSTS}; i ++ ) reached += pow( 1.0 - min( 1.0, distance( place, lampPosts[ i ] ) / POST_REACH ), 2.0 );
  return lampPostLight * reached;
}

void main() {`;

// "irradiance" is what three adds the sky light to, and "directDiffuse" holds only the sun or the moon; both vectors come in
// the space of the camera.
const AFTER_THE_SKY = `#include <lights_fragment_begin>
  vec3 lampPlace = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
  float lampUp = ( vec4( geometryNormal, 0.0 ) * viewMatrix ).y;
  vec4 indoors = roomLightAt( lampPlace.xz );
  float sheltered = indoors.a * lampShare;
  irradiance *= 1.0 - 0.8 * sheltered;
  irradiance += indoors.rgb * ( 0.72 + 0.28 * lampUp ) + lampPostsAt( lampPlace.xz ) * ( 1.0 - indoors.a ) * ( 0.6 + 0.4 * lampUp );
  reflectedLight.directDiffuse *= mix( vec3( 1.0 ), sunIndoors, sheltered );`;

function addRoomLight(shader) {
  Object.assign(shader.uniforms, uniforms);
  shader.fragmentShader = shader.fragmentShader.replace("void main() {", DECLARATIONS).replace("#include <lights_fragment_begin>", AFTER_THE_SKY);
}

const programName = () => "room-light";

export function litByRooms(material) {
  return Object.assign(material, { onBeforeCompile: addRoomLight, customProgramCacheKey: programName });
}

/** Where the lamps are: the rooms as the plan has them and the posts of the yard. */
export function placeLamps({ areas, yard }) {
  const roomOf = (id) => areas.find((area) => area.id === id);
  uniforms.roomRects.value = Object.keys(ROOM_LIGHTS).map(roomOf).flatMap(({ x, z, w, d }) => [x, z, x + w, z + d]);
  uniforms.lampPosts.value = yard.lampPosts.flatMap(({ x, z }) => [x, z]);
}

/** Colors as linear [r, g, b]: one per room, in the order of ROOM_LIGHTS, the posts, and what the sun is multiplied by indoors. */
export function setLamps({ share, rooms, posts, sunIndoors }) {
  uniforms.lampShare.value = share;
  uniforms.roomLights.value = rooms.flat();
  uniforms.lampPostLight.value = posts;
  uniforms.sunIndoors.value = sunIndoors;
}
