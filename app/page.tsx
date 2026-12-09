import { Landing } from "./landing";
import { makeQrData } from "./qr-data";

export default function Home() {
  const { path, size } = makeQrData("BIZMODUL:DEMO:CHECK-IN");
  return <Landing qrPath={path} qrSize={size} />;
}
