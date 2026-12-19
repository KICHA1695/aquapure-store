// Dynamic config so google-services.json never has to be committed:
//  - local dev:  put your file at aqua/google-services.json (git-ignored)
//  - EAS Build:  `eas secret:create --type file --name GOOGLE_SERVICES_JSON --value ./google-services.json`
module.exports = () => ({
  expo: {
    name: "AquaPure",
    slug: "aquapure-store",
    scheme: "aquapure",
    version: "1.0.0",
    orientation: "portrait",
    userInterfaceStyle: "automatic",
   plugins: [
  "expo-router",
  "expo-font",
  ["expo-notifications", { defaultChannel: "orders", color: "#087f8c" }]
],
    experiments: { typedRoutes: false },
    android: {
      package: "com.califnco.waterpurifier",
      googleServicesFile: process.env.GOOGLE_SERVICES_JSON || "./google-services.json"
    },
    web: { bundler: "metro", output: "static" },
    extra: {
      router: {},
      eas: { projectId: process.env.EAS_PROJECT_ID || "ff7e46f4-cc9b-493d-a069-018c4394a11a" }
    }
  }
});
