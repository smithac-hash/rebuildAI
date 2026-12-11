# Buyer Payments & GPS Recommendations

## Built-in Checkout (Buy now · No inspection)

- The Marketplace includes a **Buy now · No inspection** button with an in-app checkout modal supporting **UPI**, **Card**, and **NetBanking** options.
- Completed purchases save a `paid` `Order` in MongoDB, mark the listing as `Sold`, and update both Buyer and Seller Orders dashboards.

## Visit Scheduling on Send Enquiry

- Clicking **Send enquiry** prompts the buyer to select a **Preferred visit date** and an **Alternative visit date** (plus an optional note), saving both dates to the enquiry record in MongoDB so sellers can review them in **Orders**.

## Buyer GPS Selection for Better Recommendations

In the **Marketplace**, buyers can select their GPS location via:
- **Use my live GPS** (browser geolocation)
- **Quick GPS location** city presets
- **Enter coordinates** (custom latitude & longitude)

When GPS is selected, listings are scored by **Haversine distance** and **AI condition grade**, with a **Recommended near your GPS** strip and distance badges on each card. Buyers can also click **Load sample listings** to populate sample materials with GPS coordinates.
