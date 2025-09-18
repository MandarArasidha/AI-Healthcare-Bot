import { LightningElement ,wire , track} from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import loadingGif from '@salesforce/resourceUrl/animatedIcon';
import handleCreateOrder from '@salesforce/apex/DiagnosisController.handleCreateOrder';
import getDiagnosis from '@salesforce/apex/DiagnosisController.getDiagnosis';
import getCustomerDetails from '@salesforce/apex/DiagnosisController.getCustomerDetails';
import getMedicineSuggestedbyGemini from '@salesforce/apex/DiagnosisController.getMedicineSuggestedbyGemini';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class PerplexityDiagnoseBot extends NavigationMixin(LightningElement) {

orderId;
@track userPrompt = '';
@track loading = false;
@track error;
@track customerdetails = null;
loadingGifUrl = loadingGif;

    //medicine rendering on prompt check


    connectedCallback() {
        getCustomerDetails()
        .then(cust => {
            this.customerdetails = cust;
            
            if (cust) {
                const firstName = cust.Name__c ? cust.Name__c.split(' ')[0] : '';
                    this.addBotMessage(`Hello ${firstName}, I see you are ${cust.Age__c || 'unknown age'} years old ${cust.Gender__c || ''}. What symptoms can I help with today?`);
                } else {
                    this.addBotMessage('Hello! What symptoms can I help with today?');
                }
            })
            .catch(error => {
                this.addBotMessage('Hello! What symptoms can I help with today?');
            });
    }

    addBotMessage(text) {
        const id = 'bot-' + Date.now();
        this.chatMessages = [...this.chatMessages, { id, text, isUser: false, bubbleClass: 'chat-bubble bot-bubble' }];
    }

@track chatMessages = [
   // {id: 'welcome-bot-msg',
     //       text: 'Hello' +customerdetails.name+'!  and what health concerns you have today.',
     //       isUser: false,
     //       bubbleClass: 'chat-bubble bot-bubble'
            // optionally avatarSrc property if you add icons
       // }
        ];

 @track medicine = null;

fetchMedicine(chatbotResponse) {
        getMedicineSuggestedbyGemini({ geminiResponse : chatbotResponse })
            .then(result => {
                this.medicine = result;
                this.error = undefined;
/*
                 this.medicine = Array.isArray(result) ? result : (result ? [result] : []);

                const count = this.medicine.length;

    this.dispatchEvent(
        new ShowToastEvent({
            title: 'Medicine Availability',
            message:
                count > 0
                    ? 'Medicine available! Check them out.'
                    : 'Medicine unavailable. Consult Doctor for better results.',
            variant: count > 0 ? 'success' : 'warning',
        }),
    );
    */


            })
            .catch(error => {
                this.medicine = null;
                this.error = error.body ? error.body.message : error.message;
                /*
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Error fetching medicine',
                    message: this.error,
                    variant: 'error',
                }),
            );
            */
        });
        
}

    // Example for future: handleCheckout can be implemented here
    handleCheckout() {
        // Implement checkout logic here
        //On click of UI Changes perform OrderCreation put the medicine and Customer in parameter and send it to SF APex 
        const medicineId = this.medicine.Id;
        const customerId = this.customerdetails.Id;
        const priceOfMedicine = this.medicine ? Number(this.medicine.Price__c) : 0;
            handleCreateOrder({customerId, medicineId, priceOfMedicine})
            .then(orderId =>{
                console.log('orderCreated:'+orderId);
                console.log('Price:'+priceOfMedicine);
                this.orderId = orderId;
                this.navigateToOrder();
            })
            .catch(error =>{
               console.error(error);     
            });
        console.log('Checkout clicked for:', this.medicine ? this.medicine.Id : '');
    }

    navigateToOrder(){
        if(this.orderId){
            this[NavigationMixin.Navigate]({
            //Second Scenerio: Navigate to Record Page of the New Order record Created
            type: 'standard__recordPage',
            attributes :{
                recordId : this.orderId,
                objectApiName:'Order__c',
                actionName:'view' 
            }
        })
        }
        else{
            console.error('no orderId available to navigate');
        }
    }


handleInput(event){
this.userPrompt = event.target.value;
}

get isSendDisabled() {
    return this.loading || !this.userPrompt.trim();
}

async handleDiagnose(){
    if(!this.userPrompt.trim()){
        this.error = 'please enter a problem description.';
        return;
    }


    //this is where the User's Input Text is prompted to the Apex for Callout to GEMINI
    this.chatMessages = [...this.chatMessages,{id:Date.now()+'u', text: this.userPrompt, isUser: true, bubbleClass: 'chat-bubble user-bubble'}];
    this.loading = true;
    this.error = undefined;
    try{

        
        //this is where the Output is recieved for prompt from GEMINI
        const response = await getDiagnosis({ prompt: this.userPrompt});
        this.chatMessages = [...this.chatMessages, {id:Date.now()+'b', text: response, isUser: false, bubbleClass:'chat-bubble bot-bubble'} ]
        this.fetchMedicine(response);
    
    }
    catch(err){
        this.error = 'Error retrieving diagnosis. Please try again.';
    }
    finally{
        this.loading = false;
        this.userPrompt = '';

    }
    
}


handleKeyDown(event){
    if(event.key == 'Enter' && !event.shiftKey){
        event.preventDefault();
        this.handleDiagnose
    }
}

}