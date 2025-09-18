import { LightningElement, track, api, wire } from 'lwc';
import { loadScript } from 'lightning/platformResourceLoader';
import razorpay  from '@salesforce/resourceUrl/razorpay';
import getIdDetailsOfOrder from '@salesforce/apex/DiagnosisController.getIdDetailsOfOrder';
import getMedicineDetailsForOrder from '@salesforce/apex/DiagnosisController.getMedicineDetailsForOrder';
import getStatusVal from '@salesforce/apex/DiagnosisController.getStatusVal';
//getMedicineDetailsForOrder
import getCustomerDetails from '@salesforce/apex/DiagnosisController.getCustomerDetails';
//import createRazorPayOrder from '@salesforce/apex/RazorpayController.createRazorPayOrder';
import getOrderQrImage from '@salesforce/apex/QRCodeController.getOrderQrImage';




export default class MedicineOrderLWC extends LightningElement {
    @api recordId;
    @track order = null;
    @track error = '';
    @track customerDetails = null;
    @track medicineDetailsForOrders = null;
    @track qrImageBase64 = '';
    @track showQR = false;

    @track paymentError;
    @track paymentSuccess = false; 
    @track orderId;
    @track scriptLoaded = false;



    @track payment_status;


    //Load Razorpay checkout Script
    renderedCallback() {
        
        /*
        if(this.scriptLoaded){
            return;
        }
        this.scriptLoaded = true;

        loadScript(this, razorpay)
        .then(()=>{
            console.log('Razorpay script loaded');
        })
        .catch(error => {
            
            this.paymentError = 'Failed to load Razorpay Script: ' + (error && error.message ? error.message : 'Unknown error');
            console.error(error);
            this.scriptLoaded = false;
        })
        *?

        /*
        if(!window.Razorpay){
            const script= document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = () =>{
               console.log('Razorpay checkout script loaded');
               console.log('Is script being loaded-->'+this.scriptLoaded);
               this.scriptLoaded = true;
            };
            script.onerror = () =>{
                this.paymentError = 'Failed to load Razorpay script.';
            };
            document.head.appendChild(script);
        }else{
            this.scriptLoaded = true;
        }
*/
        getCustomerDetails()
        .then((result) => {
            this.customerDetails = result;
        }).catch((error) => {
            this.error = error.body ? error.body.message : error.message;
        });

        
    }
    
    //This is imperative method and Does not allow (Cacheable = true) 
    //beacause it Does not refresh data when parameters change, instead developer must manually trigger the call
    //allowa precise controll over data retrieval / Suitable for performing DML operations insert,Update,Delete

    // disabled on UI /Turned off 
    /*
    handleMakePayment(){
       
        if(!window.Razorpay){
            
            this.paymentError = 'Razorpay script not loaded yet.';
        return;
        }

        this.paymentError = undefined;
        this.paymentSuccess = false;

        createRazorPayOrder({amount : 30}) //code this to retrieve RecordId amount later
        .then(orderResponse => {

            const options = {
                key: 'rzp_test_RBEfmZMMq8moNY', //replaced key for Testing,
                    order_id: orderResponse.id,
                    currency: orderResponse.currency,
                    amount: orderResponse.amount,
                    name: 'Your Company Name',
                    description: 'Order Payment',
                handler:(response) => {
                    console.log('payment successful',response);
                    this.paymentSuccess = true;
                    this.paymentId = response.razorpay_payment_id;
                    this.paymentError = undefined;
                },
                modal:{
                    ondismiss: () => {
                        console.log('payment popup closed');
                    }
                },
                theme: { color: '#F37254' }

            };
            const rsp = new window.Razorpay(options);
            rsp.open();
            
        })
        .catch(error => {   
            this.error = error.body ? error.body.message : error.message;
            this.paymentSuccess = false;
            this.paymentId = undefined;
        });
    }
*/

        @wire(getOrderQrImage, { orderId: '$recordId' })
    wiredQrImage({ error, data }) {
        if (data) {
            this.qrImageBase64 = data;
            console.log('QR Image Base64 length:', this.qrImageBase64?.length);
            console.log('OrderId :','$recordId');
            console.log('data :'+data);
            this.error = '';
        } else if (error) {
            this.error = error.body ? error.body.message : error.message;
            this.qrImageBase64 = '';
        }
    }


    openQrModal(){
        this.showQR = true;
        this.error = null;
        this.payment_status = null;

        getStatusVal({orderId : this.recordId})
        .then((result) => {
            
            this.payment_status = result;
            
            
            console.log(this.payment_status );
        }).catch((error) => {
            this.error = error.body ? error.body.message : error.message;
        });
    }

        

        
    
    get qrImageDataUrl() {
        console.log('QR Image base64 length:', this.qrImageBase64?.length);
    return this.qrImageBase64
        ? `data:image/png;base64,${this.qrImageBase64}`
        : null;
    }

    

    @wire(getIdDetailsOfOrder, {orderId: '$recordId'})
    wiredOrder({error,data}){
    if(data){
        
        this.order = data;
        this.error = undefined;

        }else if(error){
            this.error = error.body ? error.body.message : error.message;
            this.order = undefined;
        }
    }

    @wire(getMedicineDetailsForOrder, {orderId: '$recordId'})
    wiredMedDetail({error,data}){
    if(data){
        
        this.medicineDetailsForOrders = data;
        this.error = undefined;

        }else if(error){
            this.error = error.body ? error.body.message : error.message;
            this.medicineDetailsForOrders = undefined;
        }
    }

    

}