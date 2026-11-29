import React from 'react';
import { createRoot } from 'react-dom/client';
import App2029 from '../../src/App2029.jsx';

class ReviewBoundary extends React.Component {
  state={error:false}; static getDerivedStateFromError(){return{error:true};}
  componentDidCatch(){globalThis.__atlas337Boot?.ready();}
  render(){return this.state.error?<div dir="rtl" className="atlas-gate"><h1>התצוגה לא נטענה</h1><p>אפשר לרענן ולנסות שוב. לא נשמר שינוי במוצר.</p><a href="/world">פתיחה מחדש של האטלס</a></div>:this.props.children;}
}
createRoot(document.getElementById('root')).render(<ReviewBoundary><App2029/></ReviewBoundary>);
