import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { publicResearchCategory2029 } from "../lib/publicReadingRelease2029.js";
import Posts2029Page from "./Posts2029Page.jsx";
import { postsTaxonomyLocation2029, postsTaxonomyRoute2029 } from "../lib/research/postsTaxonomy2029Route.js";

const PrayerCategorySources2029 = React.lazy(() => import("../components/experience2029/PrayerCategorySources2029.jsx"));

// The same Posts surface and anonymous reader, addressed by its exact taxonomy.
export default function PostsTaxonomy2029Page() {
  const location = useLocation();
  const navigate = useNavigate();
  const reading = publicResearchCategory2029(location.pathname);
  const catalogue = reading ? { ...location, pathname: reading.path } : location;
  const scope = postsTaxonomyRoute2029(catalogue.pathname, location.search) || { kind: "invalid", key: "", label: "כתובת לא תקינה" };
  const params = new URLSearchParams(location.search);
  const prayerOpening = scope.kind === "category" && scope.key === "תפילות"
    && !params.has("media") && !params.get("q")?.trim() && (!params.has("page") || params.getAll("page").join() === "1");
  const presentation = prayerOpening ? {
    path: catalogue.pathname,
    toolNotice: <React.Suspense fallback={null}><PrayerCategorySources2029 /></React.Suspense>,
  } : reading;
  return <Posts2029Page taxonomyScope={scope} researchCategory={presentation}
    onSearchParams={params => navigate(postsTaxonomyLocation2029(catalogue, params))} />;
}
