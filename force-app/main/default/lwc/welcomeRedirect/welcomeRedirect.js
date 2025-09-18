import { LightningElement } from 'lwc';
import { NavigationMixin } from 'lightning/navigation';

export default class WelcomeRedirect extends NavigationMixin(LightningElement) {

    handleNavigate() {
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: 'a0HIS00000025922AA', // put your Order Id here
                objectApiName: 'customer__c',
                actionName: 'view'
            }
        });
    }

    navigateToOrder(){
        this[NavigationMixin.Navigate]({
            type: 'standard__objectPage',
            attributes:{
                objectApiName: 'Order__c',
                actionName: 'list'
            },
            state: {
                filterName: 'All' // or your saved list view API name
            }

            
        });
    }
    navigateToMedicines() {
        this[NavigationMixin.Navigate]({
            type: 'standard__objectPage',
            attributes: {
                objectApiName: 'Medicine__c', // Your custom object API name
                actionName: 'list'
            },
            state: {
                filterName: 'All' // or your saved list view API name
            }
        });
    }

    
    
}