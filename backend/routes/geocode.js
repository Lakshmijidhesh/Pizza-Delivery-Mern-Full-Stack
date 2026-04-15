const express = require('express');
const router = express.Router();

// GET /api/geocode/reverse?lat=XX&lon=YY
router.get('/reverse', async (req, res) => {
  const { lat, lon } = req.query;

  if (!lat || !lon) {
    return res.status(400).json({ error: 'lat and lon are required' });
  }

  // --- PRIMARY: BigDataCloud (free, no API key, no rate-limit for reasonable use) ---
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`;
    const response = await fetch(url);

    if (!response.ok) throw new Error(`BigDataCloud status: ${response.status}`);

    const data = await response.json();

    const road = data.locality || data.localityInfo?.informative?.[0]?.name || '';
    const suburb = data.principalSubdivisionCode ? '' : (data.locality || '');

    const street = [
      data.streetNumber,
      data.streetName || road
    ].filter(Boolean).join(' ') || data.locality || '';

    const city = data.city || data.locality || data.principalSubdivision || '';
    const state = data.principalSubdivision || '';
    const country = data.countryName || '';
    const pincode = data.postcode || '';

    console.log('✅ BigDataCloud geocode success:', { street, city, state });

    return res.json({
      street: street || data.locality || '',
      city: city || '',
      pincode,
      state,
      country,
      display_name: `${street}, ${city}, ${state}, ${country}`.replace(/(^,\s*|,\s*$)/g, ''),
      raw: data
    });

  } catch (err) {
    console.warn('BigDataCloud failed, trying Nominatim fallback:', err.message);
  }

  // --- FALLBACK: Nominatim ---
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'PizzaDeliveryApp/1.0 (contact@pizzaapp.com)',
        'Accept-Language': 'en',
        'Accept': 'application/json',
        'Referer': 'http://localhost:5173'
      }
    });

    if (!response.ok) throw new Error(`Nominatim status: ${response.status}`);

    const data = await response.json();
    const addr = data.address || {};

    const street = [
      addr.house_number,
      addr.road || addr.pedestrian || addr.footway || addr.street,
      addr.suburb || addr.neighbourhood
    ].filter(Boolean).join(', ') || (data.display_name || '').split(',')[0];

    const city = addr.city || addr.town || addr.village || addr.county || '';
    const state = addr.state || '';
    const pincode = addr.postcode || '';

    console.log('✅ Nominatim fallback success:', { street, city });

    return res.json({
      street,
      city,
      pincode,
      state,
      country: addr.country || '',
      display_name: data.display_name || '',
      raw: addr
    });

  } catch (err) {
    console.error('❌ Both geocoding services failed:', err.message);
    return res.status(500).json({ error: 'Both geocoding services failed', details: err.message });
  }
});

module.exports = router;
