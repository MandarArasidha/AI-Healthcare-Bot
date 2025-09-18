import { LightningElement, track, api , wire } from 'lwc';
import {createRecord} from 'lightning/uiRecordApi';
import {ShowToastEvent} from 'lightning/platformShowToastEvent';
import CUSTOMER_OBJECT from '@salesforce/schema/Customer__c';
import GENDER_FIELD from '@salesforce/schema/Customer__c.Gender__c';
import { getObjectInfo, getPicklistValues } from 'lightning/uiObjectInfoApi';


export default class HealthCarePlusUser extends LightningElement {

     @track genderOptions = [];
    gender;
    fullName;
    age;
    medicalHistory;
    isProfileCreated = false;
    createdRecordId = null;
    isLoading = false;

    @wire(getObjectInfo, { objectApiName: CUSTOMER_OBJECT })
    objectInfo;

    // Get Picklist Values
    @wire(getPicklistValues, { recordTypeId: '$objectInfo.data.defaultRecordTypeId', fieldApiName: GENDER_FIELD })
    wiredPicklistValues({ data, error }) {
        if (data) {
            this.genderOptions = data.values;
        } else if (error) {
            console.error(error);
        }
    }
    
//existing fields
    isProfileCreated = false;
    createdRecordId = null;
showToast(title, message, variant){
    this.dispatchEvent(
        new ShowToastEvent({
        title,
        message,
        variant
        })
    );
}

handleChange(event){
    const field = event.target.dataset.id;
    this[field] = event.target.value;
    

}

    handleCreate(){
        if(!this.fullName || !this.age){
            this.showToast('full Name and Age Required','error');
            return;
        }

        this.isLoading= true;

        const fields ={
            Name__c: this.fullName,
             Age__c : this.age, 
             Gender__c : this.gender, 
             Medical_History__c : this.medicalHistory 
        }; 

        createRecord({apiName: 'Customer__c' , fields})

        .then(result =>{
            this.isLoading = false;
            this.isProfileCreated= true;
            this.createdRecordId = result.id;

            this.showToast('Success','Profile created','success');
        
            this.dispatchEvent(
            new CustomEvent('profileCreated',{
                detail: {recordId :result.id , name: this.fullName}
            })
             );
        })
        .catch(error => {
            this.isLoading = false;
            this.showToast('Error', this._getErrorMessage(error), 'error');
        }); 
    }
}