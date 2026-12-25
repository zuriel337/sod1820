// The addresses of the laboratory. It is a room of the Hall: one address, /heichal?lab=methods, and what stands after it is the open run.
export const LAB = "methods", HALL = "/heichal";
const OUT = { museum: "/book/ahavat-torah/museum", world: "/world" };
export const to = (name, more = "") => (name === LAB ? { pathname: HALL, search: `?lab=${LAB}${more ? `&${more}` : ""}` } : { pathname: OUT[name], search: more ? `?${more}` : "" });
