# Vehicle Search Feature - Quick Access to Service History

## Overview
Added a quick vehicle search feature to both Organization and Walk-in Client pages. Now you can search for any vehicle by registration number and instantly view its complete service history.

## What Was Added

### Frontend Changes

#### 1. Organization Page (`OrganizationPageEnhanced.jsx`)
- Added vehicle search input at the top of the page
- Search by registration number (e.g., "KCW 377Z")
- Instantly navigates to vehicle's complete service history
- Shows loading state while searching

#### 2. Walk-in Client Page (`ClientPageEnhanced.jsx`)
- Same vehicle search feature as organization page
- Works for all vehicles (organization and walk-in)
- Consistent UI across both pages

### Backend Changes

#### 1. New API Endpoint
**File**: `Backend/Muhoya-project-2-backend/controllers/vehiclesController.js`
- Added `searchVehicle()` function
- Endpoint: `GET /api/vehicles/search?registration=KCW377Z`
- Case-insensitive search
- Returns vehicle with owner details (organization or client)

**File**: `Backend/Muhoya-project-2-backend/routes/vehicles.routes.js`
- Added `/search` route (must be before `/:id` route)
- Accessible to all authenticated users

## How to Use

### From Organization Page
1. Go to "Fleet Organizations" page
2. Look for the "Quick Vehicle Search" section at the top
3. Enter vehicle registration number (e.g., "KCW 377Z")
4. Click "Search Vehicle" button
5. You'll be taken to the vehicle's complete service history

### From Walk-in Client Page
1. Go to "Walk-In Clients" page
2. Look for the "Quick Vehicle Search" section at the top
3. Enter vehicle registration number
4. Click "Search Vehicle"
5. View complete service history

### What You'll See
The vehicle history page shows:
- **Vehicle Details**: Registration, make/model, year, color, VIN
- **Owner Information**: 
  - Organization name and contact (for fleet vehicles)
  - Client name and contact (for walk-in vehicles)
- **Complete Service History**:
  - All services performed on the vehicle
  - Service dates
  - Parts used in each service
  - Labour costs
  - Total amounts
  - Mechanic names
  - Descriptions
- **Financial Summary**:
  - Total services count
  - Total amount spent
  - Total parts cost
  - Total labour cost

## Features

### Search Capabilities
- **Case-insensitive**: "kcw 377z" = "KCW 377Z" = "KCW377Z"
- **Exact match**: Searches for exact registration number
- **Fast**: Direct database lookup
- **Cross-client**: Works for both organization and walk-in vehicles

### User Experience
- **Loading state**: Shows "Searching..." while fetching
- **Error handling**: Shows toast notification if vehicle not found
- **Auto-navigation**: Automatically goes to history page when found
- **Clear instructions**: Placeholder text shows example format

### UI Design
- **Prominent placement**: At the top of both pages
- **Visual separation**: Border separates from client/org search
- **Icon indicators**: Vehicle icon for easy recognition
- **Responsive**: Works on mobile and desktop

## Example Searches

### Test with Seeded Data
Try searching for these vehicles:

**Pwani Oil Vehicles:**
- KCW 377Z
- KBZ 123A
- KCA 456B

**Nyewasco Vehicles:**
- KCE 789C
- KCD 012D

**DeKUT Vehicles:**
- KCF 345E
- KCG 678F

**Maguna Vehicles:**
- KCH 901G

**Walk-in Vehicles:**
- KCJ 234H
- KCK 567I

## Technical Details

### API Request
```javascript
GET /api/vehicles/search?registration=KCW377Z
Authorization: Bearer <token>
```

### API Response (Success)
```json
{
  "success": true,
  "message": "Vehicle found successfully",
  "data": {
    "id": 1,
    "registration_number": "KCW 377Z",
    "make_model": "Toyota Hilux",
    "vehicle_type": "Truck",
    "year": 2018,
    "color": "White",
    "vin": "JTFDE626500123456",
    "organization_id": 1,
    "client_id": null,
    "organization_name": "Pwani Oil Products Ltd",
    "client_name": null,
    "created_at": "2025-11-01T00:00:00.000Z"
  }
}
```

### API Response (Not Found)
```json
{
  "success": false,
  "message": "Vehicle not found",
  "error": "Vehicle not found"
}
```

### Frontend Implementation
```javascript
const handleVehicleSearch = async (e) => {
  e.preventDefault();
  if (!vehicleSearch.trim()) {
    toast.error("Please enter a vehicle registration number");
    return;
  }

  setSearchingVehicle(true);
  try {
    const response = await api.get(
      `/vehicles/search?registration=${encodeURIComponent(vehicleSearch.trim())}`
    );
    
    if (response.data && response.data.data) {
      const vehicle = response.data.data;
      navigate(`/vehicle-history/${vehicle.id}`);
    } else {
      toast.error("Vehicle not found");
    }
  } catch (error) {
    toast.error(error.response?.data?.message || "Vehicle not found");
  } finally {
    setSearchingVehicle(false);
  }
};
```

## Benefits

### For Receptionists
- **Quick lookup**: Find vehicle history without navigating through clients
- **Faster service**: Immediate access to past services
- **Better customer service**: Quick answers to customer questions

### For Mechanics
- **Service history**: See what was done before
- **Parts reference**: Check what parts were used previously
- **Maintenance tracking**: View service intervals

### For Managers
- **Quick access**: Check any vehicle's history instantly
- **Cross-reference**: Verify services across clients
- **Audit trail**: Complete service records at fingertips

## Search Tips

### Registration Number Format
- **With spaces**: "KCW 377Z" ✅
- **Without spaces**: "KCW377Z" ✅
- **Lowercase**: "kcw 377z" ✅
- **Mixed case**: "KcW 377z" ✅

### Common Issues

**"Vehicle not found"**
- Check spelling of registration number
- Verify vehicle exists in system
- Try without spaces
- Check if vehicle was added to system

**Search button disabled**
- Wait for previous search to complete
- Check internet connection

**No results showing**
- Vehicle might not have service history yet
- Check if vehicle belongs to different client type

## Files Modified

### Backend
- ✅ `controllers/vehiclesController.js` - Added searchVehicle()
- ✅ `routes/vehicles.routes.js` - Added /search route

### Frontend
- ✅ `components/OrganizationPageEnhanced.jsx` - Added vehicle search UI
- ✅ `components/ClientPageEnhanced.jsx` - Added vehicle search UI

## Future Enhancements (Optional)

1. **Autocomplete**: Suggest vehicles as you type
2. **Recent searches**: Show recently searched vehicles
3. **Partial match**: Search by partial registration
4. **Bulk search**: Search multiple vehicles at once
5. **Export history**: Download vehicle history as PDF
6. **QR code**: Scan vehicle QR code to search
7. **Voice search**: Search by speaking registration number
8. **Favorites**: Save frequently searched vehicles

## Testing

### Manual Testing Steps
1. Start backend server: `cd Backend/Muhoya-project-2-backend && npm run dev`
2. Start frontend: `cd Frontend/muhoya-project && npm run dev`
3. Login to system
4. Go to "Fleet Organizations" page
5. Enter "KCW 377Z" in vehicle search
6. Click "Search Vehicle"
7. Verify you see vehicle history page
8. Go back and try from "Walk-In Clients" page
9. Test with different vehicles
10. Test with non-existent vehicle (should show error)

### Test Cases
- ✅ Search existing vehicle (organization)
- ✅ Search existing vehicle (walk-in)
- ✅ Search non-existent vehicle
- ✅ Search with empty input
- ✅ Search with spaces in registration
- ✅ Search without spaces
- ✅ Search with lowercase
- ✅ Search with mixed case
- ✅ Navigation to history page
- ✅ Error toast display

---

**Status**: ✅ Complete and ready to use
**Date**: May 4, 2026
**Version**: 1.0.0
