import { useMemo, useRef } from "react";
import { env } from "../constants/env";
import { StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";

type Props = {
  amount: number;
  email: string;
  phone: string;
  onComplete: (paymentId: string | null) => void;
};

export function RazorpayCheckout({ amount, email, phone, onComplete }: Props) {
  const finished = useRef(false);
  const html = useMemo(() => {
    const key = env.razorpayKeyId;
    // Escape "<" so user text cannot close the script tag.
    const safe = (value: string) => JSON.stringify(value).replace(/</g, "\\u003c");
    const safeEmail = safe(email);
    const safePhone = safe(phone);
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>
    <script src="https://checkout.razorpay.com/v1/checkout.js" onerror="window.ReactNativeWebView.postMessage('cancel')"></script><script>
      const options={key:${JSON.stringify(key)},amount:${Math.round(amount * 100)},currency:'INR',name:'AquaPure',description:'Water purifier order (TEST MODE)',theme:{color:'#087f8c'},prefill:{email:${safeEmail},contact:${safePhone}},
      handler:function(r){window.ReactNativeWebView.postMessage('success:'+r.razorpay_payment_id)},
      modal:{ondismiss:function(){window.ReactNativeWebView.postMessage('cancel')} }};
      const checkout=new Razorpay(options);checkout.open();
    </script></body></html>`;
  }, [amount, email, phone]);

  return <View style={styles.container}>
    <WebView originWhitelist={["*"]} source={{ html }} onMessage={(event) => {
      if (finished.current) return;
      finished.current = true;
      const data = event.nativeEvent.data;
      onComplete(data.startsWith("success:") ? data.slice(8) : null);
    }} />
  </View>;
}

const styles = StyleSheet.create({ container: { flex: 1, minHeight: 420, borderRadius: 12, overflow: "hidden" } });
