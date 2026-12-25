/**
 * Module declarations for packages that ship without bundled TypeScript
 * declaration files in the installed version.
 */

declare module "recharts" {
  import type { FC, ReactNode } from "react";
  interface CommonProps { children?: ReactNode; [key: string]: unknown }
  export const AreaChart: FC<CommonProps>;
  export const Area: FC<CommonProps>;
  export const BarChart: FC<CommonProps>;
  export const Bar: FC<CommonProps>;
  export const LineChart: FC<CommonProps>;
  export const Line: FC<CommonProps>;
  export const PieChart: FC<CommonProps>;
  export const Pie: FC<CommonProps>;
  export const Cell: FC<CommonProps>;
  export const XAxis: FC<CommonProps>;
  export const YAxis: FC<CommonProps>;
  export const CartesianGrid: FC<CommonProps>;
  export const Tooltip: FC<CommonProps>;
  export const Legend: FC<CommonProps>;
  export const ResponsiveContainer: FC<CommonProps>;
  export const ReferenceLine: FC<CommonProps>;
}
