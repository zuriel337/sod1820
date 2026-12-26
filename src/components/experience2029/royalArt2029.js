// The new art, on demand: the layer and its kit arrive together, and only where royalArtRooms2029.js connects them. No room pays for them before that.
import "./royalArt2029.css";
import { ROYAL_ART_KITS_2029, dressRoyalFrame2029 } from "../../lib/royalArtKit2029.js";

export const wearRoyalArt2029 = (root, room, { parts, kit }) => dressRoyalFrame2029(root, room, ROYAL_ART_KITS_2029.find(one => one.name === kit) || ROYAL_ART_KITS_2029[0], parts);
