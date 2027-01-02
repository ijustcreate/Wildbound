export function isOp(v) {
    return typeof v === "object" && v !== null && v.__op === true;
}
export function isLayer(v) {
    return typeof v === "object" && v !== null && v.__layer === true;
}
