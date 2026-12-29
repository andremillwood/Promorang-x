// Paid placements are temporarily held until actual funded purchase,
// canonical inventory and fulfilled commercial evidence are reconciled.
const express=require('express');
const router=express.Router();
const {requireAuth,requireAdmin}=require('../middleware/auth');
const service=require('../services/featuredMarketplaceService');
const held=(_req,res)=>res.status(503).json({success:false,error:'Paid placements are temporarily unavailable',code:'FEATURED_PLACEMENT_HELD'});
router.get('/placement-types',held);
router.get('/pricing/:placementType',held);
router.get('/availability/:placementType',held);
router.get('/active',held);
router.post('/book',requireAuth,held);
router.post('/:placementId/record-impression',held);
router.post('/:placementId/record-click',held);
router.get('/revenue-stats',requireAuth,requireAdmin,held);
router.post('/:bookingId/activate',requireAuth,requireAdmin,held);
router.post('/:bookingId/checkout',requireAuth,held);

// Preserve owner-only historical readback without exposing payment codes,
// references or implying that the recorded legacy status proves settlement.
router.get('/my-bookings',requireAuth,async(req,res)=>{
    res.set('Cache-Control','private, no-store');
    try {
        const bookings=await service.getUserBookings(req.user.id,req.query.status||null);
        return res.json({success:true,bookings,count:bookings.length,paymentVerification:'unavailable'});
    }catch(error){
        return error.status===400?res.status(400).json({success:false,error:'Invalid status'}):held(req,res);
    }
});
router.get('/:bookingId/payment-status',requireAuth,async(req,res)=>{
    res.set('Cache-Control','private, no-store');
    try {
        const status=await service.getPaymentStatus(req.user.id,req.params.bookingId);
        return status?res.json(status):res.status(404).json({success:false,error:'Booking not found'});
    }catch{return held(req,res);}
});
module.exports=router;
