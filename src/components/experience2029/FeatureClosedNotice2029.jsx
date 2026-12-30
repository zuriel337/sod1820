import React, { lazy, Suspense } from "react";

// Every page loads this file, and almost no page shows a closed area: the words are a file of their own, and their place is kept until they arrive.
// Presentation only: availability truth always comes from site_flags via useFeatureState; this component never decides access.
const Body = lazy(() => import("./FeatureClosedNoticeBody2029.jsx"));
export default function FeatureClosedNotice2029(props) {
  return props.state?.blocked ? <Suspense fallback={<div style={{ minHeight: props.compact ? 70 : 140 }} />}><Body {...props} /></Suspense> : null;
}
