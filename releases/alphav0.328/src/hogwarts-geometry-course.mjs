// Original lesson copy. Geometry and symbolic interpretations are explicitly distinct.
// Source inspiration: Resonara's seven-circle reel; mathematical definitions from Euclid XIII
// and MathWorld's Platonic Solid. The Tree is a traditional Jewish Kabbalistic diagram,
// not a geometric theorem. The teacher is an original homage to Arithmancy professor Vector.
const q=(level,label,answer)=>({level,label,answer});
const exam=(prompt,options,correct,explanation)=>({prompt,options,correct,explanation});
export const GEOMETRY_LESSONS=Object.freeze([
 {id:'seed',title:'I · The Seed of Life',summary:'One circle, six companions. Put the compass point at the center of each neighboring circle, all with the same radius. Seven overlapping circles reveal a six-petalled rosette. Watch the chalk travel around each new center.',
 questions:[
 q('Notice','Why are there seven circles?','One sits at the center, with six around it. Count their centers rather than the petals.'),
 q('Explore','Why do the petals match?','Each outer center is one radius from the middle. Turning the arrangement by 60° maps it onto itself.'),
 q('Reason','What happens if we change one radius?','The equal intersections break symmetry. You can still draw a beautiful pattern, but its sixfold rotation is no longer exact.'),
 q('Reflect','Is this a special law of nature?','It is a construction we can prove. People also use it as a symbol of beginnings; symbolism is not evidence of a hidden physical force.')],
 check:exam('Which rule makes the six outer circles form a regular ring?', ['Choose six different radii','Use equal circles, with centers one radius from the middle','Place each circle wherever it looks nice'],1,'Equal spacing and equal radii produce the repeating intersections and sixfold symmetry.')},
 {id:'flower',title:'II · The Flower of Life',summary:'Extend the same rule into a second ring: twelve more centers make nineteen. The lattice of circle centers contains equilateral triangles and hexagons. The design can grow outward indefinitely.',
 questions:[
 q('Notice','How many circles are in this drawing?','Nineteen: the original seven plus twelve on the second ring.'),
 q('Explore','How do I continue the pattern?','Keep the compass radius fixed. Add centers at the next hexagonal-lattice points.'),
 q('Reason','How many circles would the third ring add?','Eighteen. Each new ring adds six times its ring number, so 1 + 6 + 12 + 18 = 37 circles.'),
 q('Reflect','Does the pattern explain all life?','It shows how simple local rules make complex structure. Similar patterns occur in art and some natural forms, but the drawing is not a universal explanation of biology.')],
 check:exam('A third complete ring is added to the 19-circle flower. How many centers are there now?', ['25','31','37'],2,'The third ring has 6 × 3 = 18 centers. 19 + 18 = 37.')},
 {id:'tree',title:'III · The Tree of Life',summary:'Ten points and paths form one traditional Tree of Life diagram. It comes from Jewish Kabbalistic tradition, where its meanings are spiritual and philosophical. Our chalk lays it over the circle lattice to compare a network with a repeating pattern.',
 questions:[
 q('Notice','What are the ten circles?','They represent ten sefirot in one traditional diagram. They are symbolic concepts, not literal atoms or planets.'),
 q('Explore','Why are the paths important?','They show connections between concepts. A path changes what can be reached in a network.'),
 q('Reason','Is there only one Tree of Life diagram?','No. Different traditions and manuscripts organize and interpret the ten sefirot and paths in different ways.'),
 q('Reflect','Is the overlay proof of a spiritual claim?','No. A correspondence in a drawing may be meaningful to a tradition; it does not prove a physical or metaphysical theory.')],
 check:exam('What is a careful conclusion from a traditional Tree diagram fitting over the flower?', ['The two drawings can be compared, but the fit does not prove a physical law','The diagram proves that every spiritual belief is scientifically true','The traditional symbols must be atoms'],0,'An overlay is a geometric observation and may be a cultural symbol. It is not an experimental proof.')},
 {id:'cube',title:'IV · Metatron’s Cube',summary:'Select thirteen centers in the flower pattern, then link every pair exactly once. The dazzling web is often called Metatron’s Cube. Count the possible connections rather than assuming every crossing is another center.',
 questions:[
 q('Notice','How many centers are we joining?','Thirteen: the middle point and two six-point rings.'),
 q('Explore','Why are there 78 connections?','Each of thirteen centers connects to twelve others. That counts each pair twice, so 13 × 12 ÷ 2 = 78.'),
 q('Reason','Do crossings add more centers?','Not in this construction. A line can cross another line without creating a new vertex of the original graph.'),
 q('Reflect','Why see different shapes in one drawing?','We can choose subsets of the many lines and view them as projections. Which shapes appear depends on the chosen edges and viewing angle.')],
 check:exam('Why divide 13 × 12 by two when counting the links?', ['Because half the circles disappear','Each connection is counted from both endpoints','There are only six lines in a cube'],1,'An undirected connection has two endpoints and must be counted only once.')},
 {id:'solids',title:'V · Five perfect solids',summary:'Turn the chalk into three-dimensional wireframes: tetrahedron, cube, octahedron, dodecahedron and icosahedron. A Platonic solid is convex, has identical regular polygon faces, and the same number of faces meeting at every vertex.',
 questions:[
 q('Notice','Which solid has six square faces?','The cube. It has eight vertices, twelve edges and six square faces.'),
 q('Explore','How do the triangle solids differ?','The tetrahedron has four triangular faces, the octahedron eight and the icosahedron twenty.'),
 q('Reason','Why exactly five?','At least three regular faces meet at a vertex, and their planar angles must total less than 360°. Triangles allow three, four or five; squares three; pentagons three. Larger regular faces cannot satisfy the condition.'),
 q('Reflect','Are these really hidden inside all matter?','They are exact mathematical forms. Symmetry appears in crystals and models, but no single sketch proves all matter follows those five shapes.')],
 check:exam('Why cannot three regular hexagons meet at a corner of a convex Platonic solid?', ['They have different angles','Three 120° angles total 360°, making a flat sheet','Hexagons cannot be drawn'],1,'A convex corner needs a positive angular gap. Three regular hexagons already fill 360°.')},
 {id:'synthesis',title:'VI · Pattern, sound and meaning',summary:'All the drawings can be compared on one board. Metaphysics asks questions about reality, existence and what things are. The reel pairs geometry with a tone labelled 852 Hz: that is 852 oscillations per second, not a proven magical or healing frequency.',
 questions:[
 q('Notice','What does 852 Hz mean?','It describes the frequency of a repeating signal: 852 cycles each second.'),
 q('Explore','Why pair shapes with sound?','A steady tone can accompany concentration or art. Both waves and repeated geometric shapes can show periodicity, but that is an analogy.'),
 q('Reason','How would we test an extraordinary claim?','Define a measurable prediction, compare against a fair control, repeat, and see whether the evidence supports the claim.'),
 q('Reflect','What can metaphysics ask that geometry cannot answer alone?','Geometry can prove relationships within a model. Metaphysics asks about existence, identity, mind and reality. A beautiful diagram can prompt a question without answering it.')],
 check:exam('Which statement separates measurable evidence from personal interpretation?', ['A tone at 852 Hz is scientifically shown to unlock every form of knowledge','Frequency measures cycles per second; any further claim needs evidence','All ancient symbols must be wrong because they are old'],1,'Frequency is measurable. Cultural, personal and metaphysical significance may be explored without making unsupported physical claims.')}
]);
export const GEOMETRY_REWARD='geometers_compass';
export const GEOMETRY_EXAM_PASS=5;
export const GEOMETRY_CLASS_HOURS='08:00–12:00 / 14:00–18:00';
export function geometryClassOpen(hour){return Number.isFinite(hour)&&((hour>=8&&hour<12)||(hour>=14&&hour<18));}
