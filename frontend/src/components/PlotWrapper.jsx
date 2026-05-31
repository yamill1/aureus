import { useEffect, useRef } from "react";
import Plotly from "plotly.js-dist-min";

export default function PlotWrapper({ data, layout, config, style }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    Plotly.newPlot(ref.current, data, layout, { displayModeBar: false, responsive: true, ...config });
    return () => { if (ref.current) Plotly.purge(ref.current); };
  }, [data, layout, config]);

  return <div ref={ref} style={style} />;
}
