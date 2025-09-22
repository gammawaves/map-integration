let map;
let marker;
let placesService;
let autocomplete;
let infoWindow;

function initMap() {
  // Try to get user's current location first
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        initializeMap(userLocation, 15); // Higher zoom for current location
        console.log("📍 Using user's current location:", userLocation);
      },
      (error) => {
        console.warn("⚠️ Geolocation failed:", error.message);
        // Fallback to default location
        const defaultLocation = { lat: 12.9716, lng: 77.5946 };
        initializeMap(defaultLocation, 8);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5 minutes
      }
    );
  } else {
    console.warn("⚠️ Geolocation not supported");
    const defaultLocation = { lat: 12.9716, lng: 77.5946 };
    initializeMap(defaultLocation, 8);
  }

  // Initialize search functionality
  initializeSearch();
}

function initializeMap(center, zoom) {
  map = new google.maps.Map(document.getElementById("map"), {
    center,
    zoom,
  });

  // Initialize Places Service
  placesService = new google.maps.places.PlacesService(map);

  // Initialize InfoWindow for location messages
  infoWindow = new google.maps.InfoWindow();

  // Add location button as map control (like Google's example)
  const locationButton = document.createElement("button");
  locationButton.textContent = "📍 Current Location";
  locationButton.classList.add("custom-map-control-button");

  // Style the button
  locationButton.style.backgroundColor = "#fff";
  locationButton.style.border = "2px solid #fff";
  locationButton.style.borderRadius = "3px";
  locationButton.style.boxShadow = "0 2px 6px rgba(0,0,0,.15)";
  locationButton.style.color = "rgb(25,25,25)";
  locationButton.style.cursor = "pointer";
  locationButton.style.fontFamily = "Roboto,Arial,sans-serif";
  locationButton.style.fontSize = "16px";
  locationButton.style.lineHeight = "38px";
  locationButton.style.margin = "8px 0 22px";
  locationButton.style.padding = "0 5px";
  locationButton.style.textAlign = "center";

  locationButton.addEventListener("click", () => {
    getCurrentLocation();
  });

  map.controls[google.maps.ControlPosition.TOP_CENTER].push(locationButton);

  // Listen for clicks on map
  map.addListener("click", (e) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();

    // If marker already exists, move it, else create new
    if (marker) {
      marker.setPosition(e.latLng);
    } else {
      marker = new google.maps.Marker({
        position: e.latLng,
        map: map,
      });
    }

    // Show coordinates
    document.getElementById("lat").textContent = lat.toFixed(6);
    document.getElementById("lng").textContent = lng.toFixed(6);

    // Get location details using Places API
    getLocationDetailsUsingPlaces(lat, lng);
  });
}

function initializeSearch() {
  // Initialize Places Autocomplete
  const input = document.getElementById("search-input");
  autocomplete = new google.maps.places.Autocomplete(input, {
    fields: ["place_id", "geometry", "name", "formatted_address"]
  });

  // When user selects a place from autocomplete
  autocomplete.addListener("place_changed", () => {
    const place = autocomplete.getPlace();

    if (!place.geometry || !place.geometry.location) {
      console.error("❌ No geometry found for selected place");
      return;
    }

    const lat = place.geometry.location.lat();
    const lng = place.geometry.location.lng();

    console.log("🔍 Selected place:", place.name, "at", lat, lng);

    // Center map on selected place
    map.setCenter({ lat, lng });
    map.setZoom(15);

    // Move marker to selected place
    if (marker) {
      marker.setPosition({ lat, lng });
    } else {
      marker = new google.maps.Marker({
        position: { lat, lng },
        map: map,
      });
    }

    // Show coordinates and get location details
    document.getElementById("lat").textContent = lat.toFixed(6);
    document.getElementById("lng").textContent = lng.toFixed(6);

    getLocationDetailsUsingPlaces(lat, lng);
  });

  // Handle manual location button
  document.getElementById("locate-btn").addEventListener("click", getCurrentLocation);
}

function getCurrentLocation() {
  console.log("📍 Getting current location...");

  if (!navigator.geolocation) {
    alert("Geolocation is not supported by your browser");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const userLocation = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };

      console.log("📍 Current location found:", userLocation);

      // Center map on current location
      map.setCenter(userLocation);
      map.setZoom(15);

      // Move marker to current location
      if (marker) {
        marker.setPosition(userLocation);
      } else {
        marker = new google.maps.Marker({
          position: userLocation,
          map: map,
        });
      }

      // Show coordinates and get location details
      document.getElementById("lat").textContent = userLocation.lat.toFixed(6);
      document.getElementById("lng").textContent = userLocation.lng.toFixed(6);

      // Show info window with success message
      infoWindow.setPosition(userLocation);
      infoWindow.setContent("📍 Location found!");
      infoWindow.open(map);

      getLocationDetailsUsingPlaces(userLocation.lat, userLocation.lng);
    },
    (error) => {
      console.error("❌ Geolocation error:", error);
      handleLocationError(true, map.getCenter());
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 60000 // 1 minute
    }
  );
}

function handleLocationError(browserHasGeolocation, pos) {
  infoWindow.setPosition(pos);
  infoWindow.setContent(
    browserHasGeolocation
      ? "❌ Error: The Geolocation service failed."
      : "❌ Error: Your browser doesn't support geolocation."
  );
  infoWindow.open(map);
}

// Method 1: Using Places API Nearby Search + Place Details
function getLocationDetailsUsingPlaces(lat, lng) {
  console.log("🔄 Starting Places API search for coordinates:", lat, lng);

  // Create a nearby search request
  const request = {
    location: { lat: parseFloat(lat), lng: parseFloat(lng) },
    radius: 100, // Search within 100 meters
    type: 'establishment', // Look for establishments (buildings, businesses, etc.)
  };

  console.log("📡 Making Places API nearby search request:", request);

  placesService.nearbySearch(request, (results, status, pagination) => {
    console.log("📥 Places API response status:", status);

    if (status === google.maps.places.PlacesServiceStatus.OK && results && results.length > 0) {
      console.log("✅ Found", results.length, "places nearby");

      // Get the first (closest) result
      const nearestPlace = results[0];
      console.log("🏢 Nearest place:", nearestPlace.name);
      console.log("📍 Place ID:", nearestPlace.place_id);

      // Now get detailed information about this place
      getPlaceDetails(nearestPlace.place_id);
    } else {
      console.log("⚠️ No places found nearby, trying broader search...");

      // If no establishments found, try a broader search without type restriction
      const broadRequest = {
        location: { lat: parseFloat(lat), lng: parseFloat(lng) },
        radius: 500, // Search within 500 meters
      };

      placesService.nearbySearch(broadRequest, (broadResults, broadStatus) => {
        if (broadStatus === google.maps.places.PlacesServiceStatus.OK && broadResults && broadResults.length > 0) {
          console.log("✅ Found places with broad search:", broadResults.length);
          getPlaceDetails(broadResults[0].place_id);
        } else {
          console.log("❌ No places found, falling back to reverse geocoding");
          fallbackGeocode(lat, lng);
        }
      });
    }
  });
}

// Method 2: Get detailed place information using Place ID
function getPlaceDetails(placeId) {
  console.log("🔍 Getting details for place ID:", placeId);

  const request = {
    placeId: placeId,
    fields: ["name", "formatted_address", "address_components", "geometry", "types"]
  };

  placesService.getDetails(request, (place, status) => {
    console.log("📋 Place details response status:", status);

    if (status === google.maps.places.PlacesServiceStatus.OK && place) {
      console.log("✅ Place details received:");
      console.log("🏢 Name:", place.name);
      console.log("🏠 Address:", place.formatted_address);
      console.log("🧩 Address components:", place.address_components);

      let city = "";
      let district = "";

      // Extract city and district from address components
      if (place.address_components) {
        place.address_components.forEach((component) => {
          console.log(`📍 Component: ${component.types.join(', ')} → ${component.long_name}`);

          if (component.types.includes("locality")) {
            city = component.long_name;
            console.log("🏙️ Found city:", city);
          }
          if (component.types.includes("administrative_area_level_2")) {
            district = component.long_name;
            console.log("🏛️ Found district:", district);
          }
          if (!district && component.types.includes("sublocality_level_1")) {
            district = component.long_name;
            console.log("🏛️ Found sublocality (district):", district);
          }
        });
      }

      console.log("✅ Final result - City:", city, "District:", district);

      document.getElementById("city").textContent = city || "Not found";
      document.getElementById("district").textContent = district || "Not found";
    } else {
      console.error("❌ Failed to get place details:", status);
      document.getElementById("city").textContent = "Place Details Failed";
      document.getElementById("district").textContent = status;

      // Final fallback to basic geocoding
      console.log("🔄 Final fallback to basic geocoding");
      const geocoder = new google.maps.Geocoder();
      const latlng = { lat: parseFloat(document.getElementById("lat").textContent), lng: parseFloat(document.getElementById("lng").textContent) };

      geocoder.geocode({ location: latlng }, (results, status) => {
        if (status === "OK" && results[0]) {
          const result = results[0];
          let city = "";
          let district = "";

          result.address_components.forEach((component) => {
            if (component.types.includes("locality")) city = component.long_name;
            if (component.types.includes("administrative_area_level_2")) district = component.long_name;
          });

          document.getElementById("city").textContent = city || "Not found";
          document.getElementById("district").textContent = district || "Not found";
        }
      });
    }
  });
}

// Legacy method (keeping for reference) - Using fetch with Google Geocoding API
async function getLocationDetails(lat, lng) {
  console.log("🔄 Starting reverse geocoding for coordinates:", lat, lng);

  const apiKey = "AIzaSyAkfVTudAgx027MhNA2xyaKXPrfVWFm0GM";
  const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`;

  console.log("📡 Making API request to:", url);

  try {
    const res = await fetch(url);
    console.log("📥 Response received, status:", res.status);

    const data = await res.json();
    console.log("📋 API Response data:", data);

    if (data.status === "OK" && data.results.length > 0) {
      const result = data.results[0];
      console.log("🏠 Full address:", result.formatted_address);
      console.log("🧩 Address components:", result.address_components);

      let city = "";
      let district = "";

      result.address_components.forEach((component) => {
        console.log(`📍 Component: ${component.types.join(', ')} → ${component.long_name}`);

        if (component.types.includes("locality")) {
          city = component.long_name;
          console.log("🏙️ Found city:", city);
        }
        if (component.types.includes("postal_town") && !city) {
          city = component.long_name;
          console.log("🏙️ Found postal town (city):", city);
        }
        if (component.types.includes("administrative_area_level_2")) {
          district = component.long_name;
          console.log("🏛️ Found district:", district);
        }
        if (!district && component.types.includes("sublocality_level_1")) {
          district = component.long_name;
          console.log("🏛️ Found sublocality (district):", district);
        }
      });

      console.log("✅ Final result - City:", city, "District:", district);

      document.getElementById("city").textContent = city || "Not found";
      document.getElementById("district").textContent = district || "Not found";
    } else {
      console.error("❌ API Error - Status:", data.status, "Message:", data.error_message);
      document.getElementById("city").textContent = "API Error";
      document.getElementById("district").textContent = data.error_message || "Unknown error";
    }
  } catch (err) {
    console.error("❌ Network error:", err);
    document.getElementById("city").textContent = "Network Error";
    document.getElementById("district").textContent = err.message;
  }
}

// Fallback method using Google's built-in Geocoder
function fallbackGeocode(lat, lng) {
  console.log("🔄 Using Google Maps built-in Geocoder");

  const geocoder = new google.maps.Geocoder();
  const latlng = { lat: parseFloat(lat), lng: parseFloat(lng) };

  geocoder.geocode({ location: latlng }, (results, status) => {
    if (status === "OK" && results[0]) {
      console.log("✅ Fallback geocoding successful!");
      console.log("🏠 Full address:", results[0].formatted_address);

      const result = results[0];
      let city = "";
      let district = "";

      result.address_components.forEach((component) => {
        if (component.types.includes("locality")) city = component.long_name;
        if (component.types.includes("administrative_area_level_2")) district = component.long_name;
      });

      document.getElementById("city").textContent = city || "Not found";
      document.getElementById("district").textContent = district || "Not found";
    } else {
      console.error("❌ Fallback geocoding also failed:", status);
      document.getElementById("city").textContent = "Geocoding failed";
      document.getElementById("district").textContent = status;
    }
  });
}