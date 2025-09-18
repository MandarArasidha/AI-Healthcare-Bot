import { LightningElement ,wire , track, api} from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import loadingGif from '@salesforce/resourceUrl/animatedIcon';
import handleCreateOrder from '@salesforce/apex/DiagnosisController.handleCreateOrder';
import handleConversation from '@salesforce/apex/DiagnosisController.handleConversation';
import getCustomerDetails from '@salesforce/apex/DiagnosisController.getCustomerDetails';
import getMedicineSuggestedbyGemini from '@salesforce/apex/DiagnosisController.getMedicineSuggestedbyGemini';
import createNewSession from '@salesforce/apex/SessionHandler.createNewSession';
import updateSessionHistory from '@salesforce/apex/SessionHandler.updateSessionHistory';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class ChatbotComponent extends NavigationMixin(LightningElement)  {
    
 @api recordId;
orderId;
@track userPrompt = '';
@track loading = false;
@track error;
@track customerdetails = null;
loadingGifUrl = loadingGif;

@track sessionId;

    //medicine rendering on prompt check
   connectedCallback() {

        this.startChatsession();


        getCustomerDetails()
        .then(cust => {
            this.customerdetails = cust;
            
            if (cust) {
                const firstName = cust.Name__c ? cust.Name__c.split(' ')[0] : '';
                    this.addBotMessage(`Hello ${firstName}, I see you are ${cust.Age__c || 'unknown age'} years old ${cust.Gender__c || ''}. I am your health assistant. I can help you understand your symptoms and suggest over-the-counter (OTC) options if appropriate. Is that okay with you?`);
                } else {
                    this.addBotMessage('Hello! What symptoms can I help with today?');
                }
            })
            .catch(error => {
                this.addBotMessage('Hello! What symptoms can I help with today?');
            });
    }

async startChatsession(){
    try{
         console.log('Current recordId  '+this.recordId);
        this.sessionId = await createNewSession({userId: this.recordId});
        console.log('new session got created '+this.sessionId);
        /*
        createNewSession({userId: this.recordId})
        .then(data => {
            this.sessionId = data;
            console.log('new session got created '+this.sessionId);
        }).catch(error =>{
            this.error = error.body ? error.body.message : error.message;
        });
        */
    }catch(error){
        this.error = error.body ? error.body.message : error.message;
        console.error('Error creating session:', error);
    }
    
}
    
    addBotMessage(text) {
        const id = 'bot-' + Date.now();
        this.chatMessages = [...this.chatMessages, { id, text, isUser: false, bubbleClass: 'chat-bubble bot-bubble' }];
    }

@track chatMessages = [
        ];

 @track medicine = null;

fetchMedicine(chatbotResponse) {
        getMedicineSuggestedbyGemini({ geminiResponse : chatbotResponse })
            .then(result => {
                this.medicine = result;
                this.error = undefined;


            })
            .catch(error => {
                this.medicine = null;
                this.error = error.body ? error.body.message : error.message;
           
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
        console.log('Reached Response Block Waiting for GEMINI RESPONSE and session....'+ this.sessionId);
        const response = await handleConversation({ prompt: this.userPrompt, sessionId: this.sessionId }); //,sessionId: this.sessionId

        await updateSessionHistory({
            sessionId: this.sessionId,
            userPrompt: this.userPrompt,
            botResponse: response

        });

        

        this.chatMessages = [...this.chatMessages, {id:Date.now()+'b', text: response, isUser: false, bubbleClass:'chat-bubble bot-bubble'} ];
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