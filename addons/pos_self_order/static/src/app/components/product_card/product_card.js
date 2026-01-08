import { Component } from "@odoo/owl";
import { useSelfOrder } from "@pos_self_order/app/services/self_order_service";
import { ProductNameWidget } from "@pos_self_order/app/components/product_name_widget/product_name_widget";

export class ProductCard extends Component {
    static template = "pos_self_order.ProductCard";
    static props = ["product", "onClick", "qty?"];
    static components = { ProductNameWidget };

    setup() {
        this.selfOrder = useSelfOrder();
    }

    get product() {
        return this.props.product;
    }

    get qty() {
        return this.props.qty;
    }

    get isAvailable() {
        return this.product.self_order_available && this.selfOrder.isProductAvailable(this.product);
    }

    onClickProduct(target) {
        this.props.onClick(this.product, target);
    }
}
